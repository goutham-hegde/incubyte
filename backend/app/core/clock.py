from datetime import UTC, datetime


def utc_now() -> datetime:
    """Current time as a timezone-aware UTC datetime (all timestamps in the API are UTC)."""
    return datetime.now(UTC)
