from decimal import Decimal

from app.core.clock import utc_now
from app.core.errors import BusinessRuleError, ConflictError, ForbiddenError, NotFoundError
from app.core.unit_of_work import UnitOfWork
from app.models.booking import Booking, BookingStatus
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository


class BookingService:
    """Booking and cancellation rules."""

    def __init__(self, events: EventRepository, bookings: BookingRepository, uow: UnitOfWork) -> None:
        self._events = events
        self._bookings = bookings
        self._uow = uow

    def book(self, user: User, event_id: int, tickets: int) -> Booking:
        event = self._events.get(event_id)
        if event is None:
            raise NotFoundError("Event not found")

        now = utc_now()
        if event.starts_at <= now:
            raise BusinessRuleError("This event has already started and can no longer be booked")
        if event.seats_available <= 0:
            raise BusinessRuleError("This event is sold out")
        if tickets > event.seats_available:
            raise BusinessRuleError(f"Only {event.seats_available} seat(s) available, but {tickets} requested")

        # The checks above give friendly messages; this single UPDATE is what actually prevents
        # overselling when two requests arrive at the same moment.
        if not self._events.reserve_seats(event.id, tickets, now):
            self._uow.rollback()
            raise BusinessRuleError("Those seats were just taken by someone else. Please try again.")

        booking = Booking(
            user_id=user.id,
            event_id=event.id,
            tickets=tickets,
            total_price=(event.ticket_price * tickets).quantize(Decimal("0.01")),  # price NOW, kept forever
            booked_at=now,
            status=BookingStatus.CONFIRMED,
        )
        self._bookings.add(booking)
        self._uow.commit()  # seats taken and booking saved together, or neither
        self._bookings.refresh(booking)
        return booking

    def list_for_user(self, user: User) -> list[Booking]:
        return self._bookings.list_for_user(user.id)

    def cancel(self, user: User, booking_id: int) -> Booking:
        booking = self._bookings.get(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.user_id != user.id:
            raise ForbiddenError("You can only cancel your own bookings")
        if booking.status == BookingStatus.CANCELLED:
            raise ConflictError("This booking is already cancelled")
        if booking.event.starts_at <= utc_now():
            raise BusinessRuleError("Bookings cannot be cancelled after the event has started")

        # Conditional UPDATE: if two cancel requests race, only one wins and seats come back once.
        if not self._bookings.mark_cancelled(booking.id):
            self._uow.rollback()
            raise ConflictError("This booking is already cancelled")
        self._events.increase_seats(booking.event_id, booking.tickets)
        self._uow.commit()
        self._bookings.refresh(booking)
        return booking
