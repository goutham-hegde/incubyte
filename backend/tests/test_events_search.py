"""GET /api/events/search"""
from decimal import Decimal

from app.models.event import EventCategory
from tests.helpers import future, past

SEARCH_URL = "/api/events/search"


def codes(response):
    assert response.status_code == 200, response.text
    return [event["event_code"] for event in response.json()]


def test_search_without_filters_returns_all_upcoming_events(client, make_event, user_headers):
    make_event(event_code="A", starts_at=future(1))
    make_event(event_code="B", starts_at=future(2))
    make_event(event_code="OLD", starts_at=past(3))

    assert codes(client.get(SEARCH_URL, headers=user_headers)) == ["A", "B"]


def test_search_by_name_is_a_case_insensitive_contains(client, make_event, user_headers):
    make_event(event_code="A", name="Jazz Under the Stars")
    make_event(event_code="B", name="Rock Night")

    assert codes(client.get(SEARCH_URL, params={"name": "jAzZ"}, headers=user_headers)) == ["A"]


def test_search_by_venue(client, make_event, user_headers):
    make_event(event_code="A", venue="Beach Arena")
    make_event(event_code="B", venue="City Hall")

    assert codes(client.get(SEARCH_URL, params={"venue": "arena"}, headers=user_headers)) == ["A"]


def test_search_by_category(client, make_event, user_headers):
    make_event(event_code="A", category=EventCategory.SPORTS)
    make_event(event_code="B", category=EventCategory.THEATRE)

    assert codes(client.get(SEARCH_URL, params={"category": "sports"}, headers=user_headers)) == ["A"]


def test_search_by_price_range_is_inclusive(client, make_event, user_headers):
    make_event(event_code="CHEAP", ticket_price=Decimal("10.00"))
    make_event(event_code="MID", ticket_price=Decimal("50.00"))
    make_event(event_code="PRICEY", ticket_price=Decimal("200.00"))

    both = client.get(SEARCH_URL, params={"min_price": 10, "max_price": 50}, headers=user_headers)
    only_min = client.get(SEARCH_URL, params={"min_price": 60}, headers=user_headers)
    only_max = client.get(SEARCH_URL, params={"max_price": 49.99}, headers=user_headers)

    assert codes(both) == ["CHEAP", "MID"] or sorted(codes(both)) == ["CHEAP", "MID"]
    assert codes(only_min) == ["PRICEY"]
    assert codes(only_max) == ["CHEAP"]


def test_search_by_date_range_is_inclusive_of_both_days(client, make_event, user_headers):
    from datetime import UTC, datetime

    make_event(event_code="JAN10", starts_at=datetime(2030, 1, 10, 23, 30, tzinfo=UTC))
    make_event(event_code="JAN15", starts_at=datetime(2030, 1, 15, 0, 0, tzinfo=UTC))
    make_event(event_code="JAN20", starts_at=datetime(2030, 1, 20, 12, 0, tzinfo=UTC))

    params = {"start_date": "2030-01-10", "end_date": "2030-01-15"}

    assert codes(client.get(SEARCH_URL, params=params, headers=user_headers)) == ["JAN10", "JAN15"]


def test_search_combines_filters_with_and(client, make_event, user_headers):
    make_event(event_code="MATCH", name="Jazz Night", category=EventCategory.CONCERT, ticket_price=Decimal("40"))
    make_event(event_code="WRONG-CAT", name="Jazz Talk", category=EventCategory.CONFERENCE, ticket_price=Decimal("40"))
    make_event(event_code="WRONG-PRICE", name="Jazz Gala", category=EventCategory.CONCERT, ticket_price=Decimal("400"))

    params = {"name": "jazz", "category": "concert", "max_price": 100}

    assert codes(client.get(SEARCH_URL, params=params, headers=user_headers)) == ["MATCH"]


def test_search_never_returns_past_events(client, make_event, user_headers):
    make_event(event_code="OLD", name="Jazz", starts_at=past(2))

    assert codes(client.get(SEARCH_URL, params={"name": "jazz"}, headers=user_headers)) == []


def test_search_treats_wildcards_literally(client, make_event, user_headers):
    make_event(event_code="A", name="100% Live")
    make_event(event_code="B", name="Anything")

    assert codes(client.get(SEARCH_URL, params={"name": "%"}, headers=user_headers)) == ["A"]


def test_search_rejects_invalid_filters(client, user_headers):
    bad_params = [
        {"category": "festival"},
        {"min_price": "abc"},
        {"start_date": "not-a-date"},
        {"min_price": 50, "max_price": 10},
        {"start_date": "2030-02-01", "end_date": "2030-01-01"},
        {"min_price": -5},
    ]
    for params in bad_params:
        assert client.get(SEARCH_URL, params=params, headers=user_headers).status_code == 422, params


def test_search_accepts_the_last_possible_end_date(client, make_event, user_headers):
    make_event(event_code="A", starts_at=future(1))

    response = client.get(SEARCH_URL, params={"end_date": "9999-12-31"}, headers=user_headers)

    assert codes(response) == ["A"]
