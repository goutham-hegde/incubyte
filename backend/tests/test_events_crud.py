"""POST/PUT/DELETE /api/events, GET /api/events"""
from datetime import timedelta

from app.models.booking import Booking, BookingStatus
from app.repositories.event_repository import EventRepository
from tests.helpers import event_payload, future, past

EVENTS_URL = "/api/events"


# ---- authentication and authorisation ---------------------------------------
def test_every_event_endpoint_requires_a_token(client, make_event):
    event = make_event()
    calls = [
        ("get", EVENTS_URL),
        ("get", f"{EVENTS_URL}/search"),
        ("post", EVENTS_URL),
        ("put", f"{EVENTS_URL}/{event.id}"),
        ("delete", f"{EVENTS_URL}/{event.id}"),
        ("post", f"{EVENTS_URL}/{event.id}/add-seats"),
        ("post", f"{EVENTS_URL}/{event.id}/book"),
    ]
    for method, url in calls:
        assert getattr(client, method)(url).status_code == 401, f"{method.upper()} {url}"


def test_regular_users_cannot_create_update_or_delete_events(client, make_event, user_headers):
    event = make_event()

    assert client.post(EVENTS_URL, json=event_payload(), headers=user_headers).status_code == 403
    assert client.put(f"{EVENTS_URL}/{event.id}", json=event_payload(), headers=user_headers).status_code == 403
    assert client.delete(f"{EVENTS_URL}/{event.id}", headers=user_headers).status_code == 403


# ---- create -----------------------------------------------------------------
def test_admin_creates_an_event(client, admin_headers):
    response = client.post(EVENTS_URL, json=event_payload(), headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert isinstance(body["id"], int)
    assert body["event_code"] == "CONC-001"
    assert body["name"] == "Sunset Live"
    assert body["venue"] == "Beach Arena"
    assert body["category"] == "concert"
    assert body["ticket_price"] == 49.99
    assert body["seats_available"] == 120
    assert body["starts_at"].endswith("Z")


def test_created_event_appears_in_the_list(client, admin_headers, user_headers):
    client.post(EVENTS_URL, json=event_payload(), headers=admin_headers)

    events = client.get(EVENTS_URL, headers=user_headers).json()

    assert [e["event_code"] for e in events] == ["CONC-001"]


def test_creating_an_event_with_a_duplicate_code_is_rejected(client, admin_headers):
    client.post(EVENTS_URL, json=event_payload(), headers=admin_headers)

    response = client.post(EVENTS_URL, json=event_payload(name="Other"), headers=admin_headers)

    assert response.status_code == 409
    assert "CONC-001" in response.json()["detail"]


def test_event_codes_are_unique_regardless_of_letter_case(client, admin_headers):
    client.post(EVENTS_URL, json=event_payload(event_code="CONC-001"), headers=admin_headers)

    response = client.post(EVENTS_URL, json=event_payload(event_code="conc-001"), headers=admin_headers)

    assert response.status_code == 409


def test_naive_start_times_are_treated_as_utc(client, admin_headers):
    response = client.post(
        EVENTS_URL, json=event_payload(starts_at="2030-01-15T18:30:00"), headers=admin_headers
    )

    assert response.status_code == 201
    assert response.json()["starts_at"] == "2030-01-15T18:30:00Z"


def test_event_validation_errors(client, admin_headers):
    bad_bodies = {
        "negative price": event_payload(ticket_price=-1),
        "negative seats": event_payload(seats_available=-5),
        "fractional seats": event_payload(seats_available=2.5),
        "unknown category": event_payload(category="festival"),
        "blank name": event_payload(name="   "),
        "bad date": event_payload(starts_at="tomorrow-ish"),
        "price with 3 decimals": event_payload(ticket_price=10.999),
    }
    for label, body in bad_bodies.items():
        assert client.post(EVENTS_URL, json=body, headers=admin_headers).status_code == 422, label


def test_missing_fields_are_rejected(client, admin_headers):
    response = client.post(EVENTS_URL, json={"name": "Only a name"}, headers=admin_headers)

    assert response.status_code == 422


# ---- list -------------------------------------------------------------------
def test_list_returns_only_upcoming_events_soonest_first(client, make_event, user_headers):
    later = make_event(event_code="LATER", starts_at=future(20))
    sooner = make_event(event_code="SOONER", starts_at=future(2))
    make_event(event_code="OLD", starts_at=past(1))

    response = client.get(EVENTS_URL, headers=user_headers)

    assert response.status_code == 200
    assert [e["id"] for e in response.json()] == [sooner.id, later.id]


def test_event_that_has_started_disappears_from_the_list(client, make_event, user_headers):
    make_event(starts_at=future(0) + timedelta(seconds=-1))

    assert client.get(EVENTS_URL, headers=user_headers).json() == []


def test_list_is_empty_when_there_are_no_events(client, user_headers):
    assert client.get(EVENTS_URL, headers=user_headers).json() == []


# ---- update -----------------------------------------------------------------
def test_admin_updates_an_event(client, make_event, admin_headers):
    event = make_event(event_code="OLD-CODE", ticket_price=10)

    response = client.put(
        f"{EVENTS_URL}/{event.id}",
        json=event_payload(event_code="NEW-CODE", name="Renamed", ticket_price=75.5, seats_available=10),
        headers=admin_headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert (body["id"], body["event_code"], body["name"]) == (event.id, "NEW-CODE", "Renamed")
    assert body["ticket_price"] == 75.5
    assert body["seats_available"] == 10


def test_event_can_keep_its_own_code_when_updated(client, make_event, admin_headers):
    event = make_event(event_code="KEEP-ME")

    response = client.put(
        f"{EVENTS_URL}/{event.id}", json=event_payload(event_code="KEEP-ME"), headers=admin_headers
    )

    assert response.status_code == 200


def test_updating_to_another_events_code_is_rejected(client, make_event, admin_headers):
    make_event(event_code="TAKEN")
    event = make_event(event_code="MINE")

    response = client.put(
        f"{EVENTS_URL}/{event.id}", json=event_payload(event_code="TAKEN"), headers=admin_headers
    )

    assert response.status_code == 409
    assert "TAKEN" in response.json()["detail"]


def test_updating_a_missing_event_is_not_found(client, admin_headers):
    response = client.put(f"{EVENTS_URL}/9999", json=event_payload(), headers=admin_headers)

    assert response.status_code == 404


def test_update_validates_the_body(client, make_event, admin_headers):
    event = make_event()

    response = client.put(f"{EVENTS_URL}/{event.id}", json=event_payload(ticket_price=-3), headers=admin_headers)

    assert response.status_code == 422


# ---- delete -----------------------------------------------------------------
def test_admin_deletes_an_event(client, make_event, admin_headers, user_headers):
    event = make_event()

    response = client.delete(f"{EVENTS_URL}/{event.id}", headers=admin_headers)

    assert response.status_code == 204
    assert client.get(EVENTS_URL, headers=user_headers).json() == []


def test_deleting_a_missing_event_is_not_found(client, admin_headers):
    assert client.delete(f"{EVENTS_URL}/9999", headers=admin_headers).status_code == 404


def test_an_event_with_bookings_cannot_be_deleted(client, make_event, user, admin_headers, db_session):
    event = make_event()
    db_session.add(
        Booking(
            user_id=user.id, event_id=event.id, tickets=1, total_price=event.ticket_price,
            booked_at=past(1), status=BookingStatus.CANCELLED,
        )
    )
    db_session.commit()

    response = client.delete(f"{EVENTS_URL}/{event.id}", headers=admin_headers)

    assert response.status_code == 409
    assert "booking" in response.json()["detail"].lower()


def test_deleted_event_code_can_be_reused(client, make_event, admin_headers):
    event = make_event(event_code="REUSE")
    client.delete(f"{EVENTS_URL}/{event.id}", headers=admin_headers)

    response = client.post(EVENTS_URL, json=event_payload(event_code="REUSE"), headers=admin_headers)

    assert response.status_code == 201


def test_losing_a_race_for_an_event_code_is_a_conflict(client, make_event, admin_headers, monkeypatch):
    make_event(event_code="CONC-001")
    # Two admins saving at once: both pass the "is this code free?" check before either has saved.
    monkeypatch.setattr(EventRepository, "get_by_code", lambda repository, code: None)

    response = client.post(EVENTS_URL, json=event_payload(event_code="CONC-001"), headers=admin_headers)

    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_a_race_between_codes_differing_only_in_case_is_a_conflict(client, make_event, admin_headers, monkeypatch):
    make_event(event_code="CONC-001")
    monkeypatch.setattr(EventRepository, "get_by_code", lambda repository, code: None)

    response = client.post(EVENTS_URL, json=event_payload(event_code="conc-001"), headers=admin_headers)

    assert response.status_code == 409
