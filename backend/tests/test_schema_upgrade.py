"""A database created before booking codes existed is upgraded in place (there is no migration tool)."""
from sqlalchemy import create_engine, text

from app.schema_upgrade import add_booking_codes


def test_existing_bookings_are_given_codes_once(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'old.db'}")
    with engine.begin() as db:
        db.execute(text("CREATE TABLE bookings (id INTEGER PRIMARY KEY, tickets INTEGER)"))
        db.execute(text("INSERT INTO bookings (id, tickets) VALUES (1, 2), (2, 1)"))

    add_booking_codes(engine)
    with engine.connect() as db:
        first = db.execute(text("SELECT booking_code, tickets FROM bookings ORDER BY id")).all()
    add_booking_codes(engine)  # runs on every start, so a second run must change nothing
    with engine.connect() as db:
        second = db.execute(text("SELECT booking_code, tickets FROM bookings ORDER BY id")).all()

    assert [tickets for _, tickets in first] == [2, 1]
    assert all(code.startswith("TN-") for code, _ in first)
    assert first[0][0] != first[1][0]
    assert second == first
    engine.dispose()
