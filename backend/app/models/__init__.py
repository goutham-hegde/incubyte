"""Importing this package registers every model on `Base.metadata`."""
from app.models.booking import Booking, BookingStatus
from app.models.event import Event, EventCategory
from app.models.user import User, UserRole

__all__ = ["Booking", "BookingStatus", "Event", "EventCategory", "User", "UserRole"]
