"""POST /api/events/{id}/add-seats"""
from app.models.event import Event


def url(event) -> str:
    return f"/api/events/{event.id}/add-seats"


def test_admin_adds_seats(client, make_event, admin_headers, db_session):
    event = make_event(seats_available=10)

    response = client.post(url(event), json={"seats": 50}, headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["seats_available"] == 60
    db_session.expire_all()
    assert db_session.get(Event, event.id).seats_available == 60


def test_adding_seats_to_a_sold_out_event_reopens_it(client, make_event, admin_headers):
    event = make_event(seats_available=0)

    response = client.post(url(event), json={"seats": 5}, headers=admin_headers)

    assert response.json()["seats_available"] == 5


def test_regular_users_cannot_add_seats(client, make_event, user_headers):
    event = make_event(seats_available=10)

    assert client.post(url(event), json={"seats": 5}, headers=user_headers).status_code == 403


def test_invalid_seat_counts_are_rejected_and_seats_do_not_change(client, make_event, admin_headers, db_session):
    event = make_event(seats_available=10)

    for body in [{"seats": 0}, {"seats": -5}, {"seats": 2.5}, {"seats": "ten"}, {"seats": None}, {}]:
        assert client.post(url(event), json=body, headers=admin_headers).status_code == 422, body

    db_session.expire_all()
    assert db_session.get(Event, event.id).seats_available == 10


def test_adding_seats_to_a_missing_event_is_not_found(client, admin_headers):
    assert client.post("/api/events/9999/add-seats", json={"seats": 5}, headers=admin_headers).status_code == 404
