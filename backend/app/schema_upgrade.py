"""Small in-place upgrades for databases created by an earlier version.

`create_all` only creates missing tables; it never changes an existing one. Until a migration tool is added,
each change to an existing table gets an idempotent step here, run at startup.
"""
from sqlalchemy import Engine, inspect, text

from app.core.booking_code import new_booking_code


def add_booking_codes(engine: Engine) -> None:
    """Give the bookings table a unique `booking_code` column and fill it for bookings that lack one."""
    inspector = inspect(engine)
    if not inspector.has_table("bookings"):
        return
    has_column = any(column["name"] == "booking_code" for column in inspector.get_columns("bookings"))

    with engine.begin() as db:
        if not has_column:
            db.execute(text("ALTER TABLE bookings ADD COLUMN booking_code VARCHAR(12)"))
        for booking_id in db.scalars(text("SELECT id FROM bookings WHERE booking_code IS NULL")).all():
            db.execute(
                text("UPDATE bookings SET booking_code = :code WHERE id = :id"),
                {"code": new_booking_code(), "id": booking_id},
            )
        db.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_bookings_booking_code ON bookings (booking_code)"))
