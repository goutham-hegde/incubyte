from fastapi import APIRouter, Depends, status

from app.core.deps import get_booking_service, get_current_user
from app.models.user import User
from app.routers.params import RecordId
from app.schemas.booking import BookingRead, BookRequest
from app.services.booking_service import BookingService

router = APIRouter(tags=["bookings"])


@router.post("/api/events/{event_id}/book", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
def book_tickets(
    event_id: RecordId,
    data: BookRequest,
    user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
):
    """Book tickets for an event; the seats available drop by that number."""
    return service.book(user, event_id, data.tickets)


@router.get("/api/bookings/me", response_model=list[BookingRead])
def my_bookings(user: User = Depends(get_current_user), service: BookingService = Depends(get_booking_service)):
    return service.list_for_user(user)


@router.post("/api/bookings/{booking_id}/cancel", response_model=BookingRead)
def cancel_booking(
    booking_id: RecordId, user: User = Depends(get_current_user), service: BookingService = Depends(get_booking_service)
):
    """Cancel one of your own bookings before its event starts; the tickets go back on sale."""
    return service.cancel(user, booking_id)
