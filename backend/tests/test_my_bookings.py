"""GET /api/bookings/me and POST /api/bookings/{id}/cancel"""
from datetime import timedelta
from decimal import Decimal

from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from tests.helpers import future, past

ME_URL = "/api/bookings/me"


def make_booking(db_session, user, event, tickets=2, status=BookingStatus.CONFIRMED, booked_at=None):
    booking = Booking(
        user_id=user.id, event_id=event.id, tickets=tickets,
        total_price=event.ticket_price * tickets, booked_at=booked_at or past(1), status=status,
    )
    db_session.add(booking)
    db_session.commit()
    return booking


def cancel_url(booking) -> str:
    return f"/api/bookings/{booking.id}/cancel"


def seats_left(db_session, event) -> int:
    db_session.expire_all()
    return db_session.get(Event, event.id).seats_available


# ---- GET /api/bookings/me ---------------------------------------------------
def test_me_requires_login(client):
    assert client.get(ME_URL).status_code == 401


def test_me_is_empty_for_a_new_user(client, user_headers):
    assert client.get(ME_URL, headers=user_headers).json() == []


def test_me_lists_only_my_bookings_newest_first(client, make_event, user, other_user, user_headers, db_session):
    event = make_event()
    older = make_booking(db_session, user, event, booked_at=past(3))
    newer = make_booking(db_session, user, event, booked_at=past(1))
    make_booking(db_session, other_user, event)

    response = client.get(ME_URL, headers=user_headers)

    assert response.status_code == 200
    assert [b["id"] for b in response.json()] == [newer.id, older.id]


def test_me_includes_event_details_and_booking_fields(client, make_event, user, user_headers, db_session):
    event = make_event(ticket_price=Decimal("30.00"))
    make_booking(db_session, user, event, tickets=3)

    booking = client.get(ME_URL, headers=user_headers).json()[0]

    assert booking["tickets"] == 3
    assert booking["total_price"] == 90.0
    assert booking["status"] == "confirmed"
    assert booking["event"] == {
        "id": event.id, "event_code": event.event_code, "name": event.name,
        "venue": event.venue, "starts_at": booking["event"]["starts_at"],
    }
    assert booking["event"]["starts_at"].endswith("Z")


def test_me_also_lists_bookings_for_events_that_already_started(client, make_event, user, user_headers, db_session):
    event = make_event(starts_at=past(2))
    make_booking(db_session, user, event)

    assert len(client.get(ME_URL, headers=user_headers).json()) == 1


# ---- cancel -----------------------------------------------------------------
def test_owner_cancels_a_booking_and_the_seats_come_back(client, make_event, user, user_headers, db_session):
    event = make_event(seats_available=7)
    booking = make_booking(db_session, user, event, tickets=3)

    response = client.post(cancel_url(booking), headers=user_headers)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert seats_left(db_session, event) == 10
    db_session.expire_all()
    assert db_session.get(Booking, booking.id).status == BookingStatus.CANCELLED


def test_a_booking_cannot_be_cancelled_twice(client, make_event, user, user_headers, db_session):
    event = make_event(seats_available=7)
    booking = make_booking(db_session, user, event, tickets=3)
    client.post(cancel_url(booking), headers=user_headers)

    response = client.post(cancel_url(booking), headers=user_headers)

    assert response.status_code == 409
    assert "already cancelled" in response.json()["detail"]
    assert seats_left(db_session, event) == 10  # seats are returned only once


def test_only_the_owner_can_cancel(client, make_event, user, other_user, auth_headers, db_session):
    event = make_event(seats_available=7)
    booking = make_booking(db_session, user, event)

    response = client.post(cancel_url(booking), headers=auth_headers(other_user))

    assert response.status_code == 403
    assert seats_left(db_session, event) == 7
    db_session.expire_all()
    assert db_session.get(Booking, booking.id).status == BookingStatus.CONFIRMED


def test_even_an_admin_cannot_cancel_someone_elses_booking(client, make_event, user, admin_headers, db_session):
    booking = make_booking(db_session, user, make_event())

    assert client.post(cancel_url(booking), headers=admin_headers).status_code == 403


def test_cancelling_after_the_event_started_is_rejected(client, make_event, user, user_headers, db_session):
    event = make_event(starts_at=past(1), seats_available=7)
    booking = make_booking(db_session, user, event)

    response = client.post(cancel_url(booking), headers=user_headers)

    assert response.status_code == 400
    assert "started" in response.json()["detail"].lower()
    assert seats_left(db_session, event) == 7


def test_cancelling_is_still_allowed_just_before_the_event_starts(client, make_event, user, user_headers, db_session):
    event = make_event(starts_at=future(0) + timedelta(minutes=5))
    booking = make_booking(db_session, user, event)

    assert client.post(cancel_url(booking), headers=user_headers).status_code == 200


def test_cancelling_a_missing_booking_is_not_found(client, user_headers):
    assert client.post("/api/bookings/9999/cancel", headers=user_headers).status_code == 404


def test_cancel_requires_login(client, make_event, user, db_session):
    booking = make_booking(db_session, user, make_event())

    assert client.post(cancel_url(booking)).status_code == 401


def test_cancelled_seats_can_be_booked_again(client, make_event, user, other_user, user_headers, auth_headers, db_session):
    event = make_event(seats_available=0)
    booking = make_booking(db_session, user, event, tickets=2)
    client.post(cancel_url(booking), headers=user_headers)

    response = client.post(f"/api/events/{event.id}/book", json={"tickets": 2}, headers=auth_headers(other_user))

    assert response.status_code == 201
