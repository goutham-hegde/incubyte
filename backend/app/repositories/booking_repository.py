from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.booking import Booking, BookingStatus


class BookingRepository:
    """Database access for bookings. It stages changes; the service commits them."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def add(self, booking: Booking) -> None:
        self._db.add(booking)
        self._db.flush()

    def get(self, booking_id: int) -> Booking | None:
        return self._db.get(Booking, booking_id)

    def refresh(self, booking: Booking) -> None:
        self._db.refresh(booking)

    def list_for_user(self, user_id: int) -> list[Booking]:
        query = select(Booking).where(Booking.user_id == user_id).order_by(Booking.booked_at.desc(), Booking.id.desc())
        return list(self._db.scalars(query).unique())

    def exists_for_event(self, event_id: int) -> bool:
        return self._db.scalar(select(Booking.id).where(Booking.event_id == event_id).limit(1)) is not None

    def mark_cancelled(self, booking_id: int) -> bool:
        """Flip confirmed -> cancelled in one conditional UPDATE; False if it was already cancelled."""
        result = self._db.execute(
            update(Booking)
            .where(Booking.id == booking_id, Booking.status == BookingStatus.CONFIRMED)
            .values(status=BookingStatus.CANCELLED)
        )
        return result.rowcount == 1
