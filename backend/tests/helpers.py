"""Small helpers shared by the API tests."""
from datetime import UTC, datetime, timedelta


def future(days: float = 7, hours: float = 0) -> datetime:
    return datetime.now(UTC) + timedelta(days=days, hours=hours)


def past(days: float = 1) -> datetime:
    return datetime.now(UTC) - timedelta(days=days)


def iso(moment: datetime) -> str:
    return moment.isoformat().replace("+00:00", "Z")


def event_payload(**overrides) -> dict:
    """A valid body for POST/PUT /api/events."""
    payload = {
        "event_code": "CONC-001",
        "name": "Sunset Live",
        "venue": "Beach Arena",
        "category": "concert",
        "starts_at": iso(future(7)),
        "ticket_price": 49.99,
        "seats_available": 120,
    }
    payload.update(overrides)
    return payload
