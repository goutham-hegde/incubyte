from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy.exc import IntegrityError

from app.core.clock import utc_now
from app.core.errors import ConflictError, NotFoundError
from app.core.unit_of_work import UnitOfWork
from app.models.event import Event
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.event import EventCreate, EventSearchParams, EventUpdate


class EventService:
    """Business rules for managing and browsing events."""

    def __init__(self, events: EventRepository, bookings: BookingRepository, uow: UnitOfWork) -> None:
        self._events = events
        self._bookings = bookings
        self._uow = uow

    def list_upcoming(self, filters: EventSearchParams | None = None) -> list[Event]:
        return self._events.list_upcoming(utc_now(), filters)

    def create(self, data: EventCreate) -> Event:
        self._ensure_code_is_free(data.event_code)
        event = Event(**data.model_dump())
        with self._conflict_on_duplicate(data.event_code):
            self._events.add(event)  # flushes, so a duplicate code can already fail here
            self._uow.commit()
        return event

    def update(self, event_id: int, data: EventUpdate) -> Event:
        event = self._get(event_id)
        self._ensure_code_is_free(data.event_code, owner_id=event.id)
        for field, value in data.model_dump().items():
            setattr(event, field, value)
        with self._conflict_on_duplicate(data.event_code):
            self._uow.commit()
        return event

    def delete(self, event_id: int) -> None:
        event = self._get(event_id)
        if self._bookings.exists_for_event(event.id):
            raise ConflictError("Cannot delete an event that has bookings")
        self._events.delete(event)
        self._uow.commit()

    def add_seats(self, event_id: int, seats: int) -> Event:
        event = self._get(event_id)
        self._events.increase_seats(event.id, seats)
        self._uow.commit()
        self._events.refresh(event)
        return event

    # -- helpers --------------------------------------------------------------
    def _get(self, event_id: int) -> Event:
        event = self._events.get(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        return event

    def _ensure_code_is_free(self, event_code: str, owner_id: int | None = None) -> None:
        existing = self._events.get_by_code(event_code)
        if existing is not None and existing.id != owner_id:
            raise self._duplicate_code(event_code)

    @staticmethod
    def _duplicate_code(event_code: str) -> ConflictError:
        return ConflictError(f'Event code "{event_code}" already exists')

    @contextmanager
    def _conflict_on_duplicate(self, event_code: str) -> Iterator[None]:
        """Turn a lost race on the unique event code into the same 409 as the pre-check."""
        try:
            yield
        except IntegrityError as error:
            self._uow.rollback()
            raise self._duplicate_code(event_code) from error
