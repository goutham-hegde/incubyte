"""Values too large for the database must get a clear error, never a 500."""
from app.models.event import Event
from tests.helpers import event_payload

TOO_BIG = 10**30


def test_oversized_seat_counts_are_rejected_and_seats_do_not_change(client, make_event, admin_headers, db_session):
    event = make_event(seats_available=10)

    added = client.post(f"/api/events/{event.id}/add-seats", json={"seats": TOO_BIG}, headers=admin_headers)
    created = client.post("/api/events", json=event_payload(seats_available=TOO_BIG), headers=admin_headers)

    assert (added.status_code, created.status_code) == (422, 422)
    db_session.expire_all()
    assert db_session.get(Event, event.id).seats_available == 10


def test_oversized_price_filters_are_rejected(client, user_headers):
    for name in ("min_price", "max_price"):
        response = client.get("/api/events/search", params={name: str(TOO_BIG)}, headers=user_headers)

        assert response.status_code == 422, name


def test_oversized_ids_are_rejected(client, admin_headers):
    calls = [
        ("put", f"/api/events/{TOO_BIG}", event_payload()),
        ("delete", f"/api/events/{TOO_BIG}", None),
        ("post", f"/api/events/{TOO_BIG}/add-seats", {"seats": 1}),
        ("post", f"/api/events/{TOO_BIG}/book", {"tickets": 1}),
        ("post", f"/api/bookings/{TOO_BIG}/cancel", None),
    ]
    for method, url, body in calls:
        response = client.request(method, url, json=body, headers=admin_headers)

        assert response.status_code == 422, f"{method.upper()} {url}"
