"""POST /api/events/{id}/book"""
import re
import threading
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.database import get_db
from app.main import app
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.repositories.event_repository import EventRepository
from tests.helpers import future, past


def book_url(event) -> str:
    return f"/api/events/{event.id}/book"


def seats_left(db_session, event) -> int:
    db_session.expire_all()
    return db_session.get(Event, event.id).seats_available


# ---- happy path -------------------------------------------------------------
def test_booking_creates_a_confirmed_booking_with_the_total_price(client, make_event, user, user_headers):
    event = make_event(ticket_price=Decimal("49.99"), seats_available=10)

    response = client.post(book_url(event), json={"tickets": 2}, headers=user_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["event_id"] == event.id
    assert body["tickets"] == 2
    assert body["total_price"] == 99.98
    assert body["status"] == "confirmed"
    assert body["booked_at"].endswith("Z")
    assert body["event"]["name"] == event.name
    assert body["event"]["venue"] == event.venue
    assert "user_id" not in body


def test_booking_decreases_the_seats_available(client, make_event, user_headers, db_session):
    event = make_event(seats_available=10)

    client.post(book_url(event), json={"tickets": 3}, headers=user_headers)

    assert seats_left(db_session, event) == 7


def test_booking_is_stored_against_the_logged_in_user(client, make_event, user, user_headers, db_session):
    event = make_event()

    client.post(book_url(event), json={"tickets": 1}, headers=user_headers)

    booking = db_session.query(Booking).one()
    assert (booking.user_id, booking.event_id, booking.tickets) == (user.id, event.id, 1)
    assert booking.status == BookingStatus.CONFIRMED


def test_total_price_uses_the_price_at_the_time_of_booking(client, make_event, user_headers, admin_headers, db_session):
    event = make_event(ticket_price=Decimal("20.00"))
    first = client.post(book_url(event), json={"tickets": 2}, headers=user_headers).json()

    client.put(
        f"/api/events/{event.id}",
        json={
            "event_code": event.event_code, "name": event.name, "venue": event.venue,
            "category": "concert", "starts_at": event.starts_at.isoformat(),
            "ticket_price": 99.0, "seats_available": 50,
        },
        headers=admin_headers,
    )
    second = client.post(book_url(event), json={"tickets": 2}, headers=user_headers).json()

    assert first["total_price"] == 40.0
    assert second["total_price"] == 198.0
    db_session.expire_all()
    stored = db_session.get(Booking, first["id"])
    assert stored.total_price == Decimal("40.00")


def test_booking_every_remaining_seat_is_allowed_and_sells_the_event_out(client, make_event, user_headers, db_session):
    event = make_event(seats_available=4)

    response = client.post(book_url(event), json={"tickets": 4}, headers=user_headers)

    assert response.status_code == 201
    assert seats_left(db_session, event) == 0


# ---- ticket count rules -----------------------------------------------------
def test_invalid_ticket_counts_are_rejected_and_seats_do_not_change(client, make_event, user_headers, db_session):
    event = make_event(seats_available=10)
    invalid_bodies = [
        {"tickets": 0}, {"tickets": -1}, {"tickets": 2.5}, {"tickets": "two"},
        {"tickets": None}, {"tickets": True}, {},
    ]

    for body in invalid_bodies:
        response = client.post(book_url(event), json=body, headers=user_headers)
        assert response.status_code == 422, body

    assert seats_left(db_session, event) == 10
    assert db_session.query(Booking).count() == 0


def test_booking_more_tickets_than_seats_available_is_rejected(client, make_event, user_headers, db_session):
    event = make_event(seats_available=3)

    response = client.post(book_url(event), json={"tickets": 4}, headers=user_headers)

    assert response.status_code == 400
    assert "3" in response.json()["detail"]
    assert seats_left(db_session, event) == 3
    assert db_session.query(Booking).count() == 0


def test_a_sold_out_event_cannot_be_booked(client, make_event, user_headers):
    event = make_event(seats_available=0)

    response = client.post(book_url(event), json={"tickets": 1}, headers=user_headers)

    assert response.status_code == 400
    assert "sold out" in response.json()["detail"].lower()


# ---- timing and lookup rules ------------------------------------------------
def test_an_event_that_has_started_cannot_be_booked(client, make_event, user_headers, db_session):
    event = make_event(starts_at=past(1), seats_available=10)

    response = client.post(book_url(event), json={"tickets": 1}, headers=user_headers)

    assert response.status_code == 400
    assert "started" in response.json()["detail"].lower()
    assert seats_left(db_session, event) == 10


def test_booking_a_missing_event_is_not_found(client, user_headers):
    response = client.post("/api/events/9999/book", json={"tickets": 1}, headers=user_headers)

    assert response.status_code == 404


def test_booking_requires_login(client, make_event):
    event = make_event()

    assert client.post(book_url(event), json={"tickets": 1}).status_code == 401


def test_admins_can_book_too(client, make_event, admin_headers):
    event = make_event()

    assert client.post(book_url(event), json={"tickets": 1}, headers=admin_headers).status_code == 201


# ---- no overselling ----------------------------------------------------------
def test_seat_reservation_is_atomic_and_never_oversells(make_event, db_session):
    """The conditional UPDATE refuses to take seats that are no longer there."""
    from datetime import UTC, datetime

    event = make_event(seats_available=1)
    repository = EventRepository(db_session)
    now = datetime.now(UTC)

    first = repository.reserve_seats(event.id, 1, now)
    second = repository.reserve_seats(event.id, 1, now)  # someone else already took the last seat

    assert (first, second) == (True, False)
    db_session.expire_all()
    assert db_session.get(Event, event.id).seats_available == 0


def test_two_users_cannot_both_book_the_last_seat(client, make_event, user_headers, other_user, auth_headers, db_session):
    event = make_event(seats_available=1)

    first = client.post(book_url(event), json={"tickets": 1}, headers=user_headers)
    second = client.post(book_url(event), json={"tickets": 1}, headers=auth_headers(other_user))

    assert (first.status_code, second.status_code) == (201, 400)
    assert seats_left(db_session, event) == 0
    assert db_session.query(Booking).count() == 1


def test_parallel_requests_never_oversell(
    client, engine, make_event, make_user, auth_headers, db_session, monkeypatch
):
    """Eight buyers hit the API at the same moment for three seats: exactly three get one."""
    buyers, seats = 8, 3
    event = make_event(seats_available=seats)
    headers = [auth_headers(make_user()) for _ in range(buyers)]

    # Like production, and unlike the other tests, every request gets its own database session.
    new_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def session_per_request():
        with new_session() as session:
            yield session

    app.dependency_overrides[get_db] = session_per_request

    # Hold every request until all of them have seen the seats as free, so the friendly checks
    # in the service pass for everyone and only the database guard is left to stop them.
    everyone_has_read = threading.Barrier(buyers)
    read_event = EventRepository.get

    def read_then_wait(repository, event_id):
        found = read_event(repository, event_id)
        everyone_has_read.wait(timeout=10)
        return found

    monkeypatch.setattr(EventRepository, "get", read_then_wait)

    def buy(buyer_headers):
        return TestClient(app).post(book_url(event), json={"tickets": 1}, headers=buyer_headers)

    with ThreadPoolExecutor(max_workers=buyers) as pool:
        responses = list(pool.map(buy, headers))

    assert sorted(r.status_code for r in responses) == [201] * seats + [400] * (buyers - seats)
    assert seats_left(db_session, event) == 0
    assert db_session.query(Booking).count() == seats


# ---- booking codes -----------------------------------------------------------
def test_every_booking_gets_its_own_code(client, make_event, user_headers):
    event = make_event()

    codes = [client.post(book_url(event), json={"tickets": 1}, headers=user_headers).json()["booking_code"] for _ in range(3)]

    assert all(re.fullmatch(r"TN-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}", code) for code in codes), codes
    assert len(set(codes)) == 3


def test_a_booking_keeps_its_code_after_cancelling(client, make_event, user_headers):
    event = make_event()
    booked = client.post(book_url(event), json={"tickets": 1}, headers=user_headers).json()

    cancelled = client.post(f"/api/bookings/{booked['id']}/cancel", headers=user_headers).json()
    listed = client.get("/api/bookings/me", headers=user_headers).json()

    assert cancelled["booking_code"] == booked["booking_code"]
    assert listed[0]["booking_code"] == booked["booking_code"]
