from datetime import UTC, datetime, time, timedelta

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import EventSearchParams


class EventRepository:
    """Database access for events. It stages changes; the service commits them (see UnitOfWork)."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def get(self, event_id: int) -> Event | None:
        return self._db.get(Event, event_id)

    def get_by_code(self, event_code: str) -> Event | None:
        """Event codes are unique ignoring letter case."""
        return self._db.scalar(select(Event).where(func.lower(Event.event_code) == event_code.lower()))

    def add(self, event: Event) -> None:
        self._db.add(event)
        self._db.flush()  # assigns the id without ending the transaction

    def delete(self, event: Event) -> None:
        self._db.delete(event)

    def refresh(self, event: Event) -> None:
        self._db.refresh(event)

    def list_upcoming(self, now: datetime, filters: EventSearchParams | None = None) -> list[Event]:
        """Events that have not started yet, soonest first, narrowed by the optional filters."""
        query = select(Event).where(Event.starts_at > now)

        if filters is not None:
            if filters.name:
                query = query.where(Event.name.icontains(filters.name, autoescape=True))
            if filters.venue:
                query = query.where(Event.venue.icontains(filters.venue, autoescape=True))
            if filters.category:
                query = query.where(Event.category == filters.category)
            if filters.start_date:
                query = query.where(Event.starts_at >= datetime.combine(filters.start_date, time.min, tzinfo=UTC))
            if filters.end_date:  # inclusive: everything before the start of the following day
                day_after = filters.end_date + timedelta(days=1)
                query = query.where(Event.starts_at < datetime.combine(day_after, time.min, tzinfo=UTC))
            if filters.min_price is not None:
                query = query.where(Event.ticket_price >= filters.min_price)
            if filters.max_price is not None:
                query = query.where(Event.ticket_price <= filters.max_price)

        return list(self._db.scalars(query.order_by(Event.starts_at, Event.id)))

    def reserve_seats(self, event_id: int, count: int, now: datetime) -> bool:
        """Take `count` seats in ONE conditional UPDATE, so two people can never take the same seat.

        The seats are only taken if enough are left and the event has not started. Returns False
        when the condition fails (someone else got there first).
        """
        result = self._db.execute(
            update(Event)
            .where(Event.id == event_id, Event.seats_available >= count, Event.starts_at > now)
            .values(seats_available=Event.seats_available - count)
        )
        return result.rowcount == 1

    def increase_seats(self, event_id: int, count: int) -> None:
        """Give seats back (cancellation) or add new ones (admin)."""
        self._db.execute(
            update(Event).where(Event.id == event_id).values(seats_available=Event.seats_available + count)
        )
