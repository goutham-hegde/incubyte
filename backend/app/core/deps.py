"""FastAPI dependencies that build the object graph (session -> repository -> service)
and resolve the logged-in user from the bearer token."""
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.errors import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.core.unit_of_work import UnitOfWork
from app.database import get_db
from app.models.user import User, UserRole
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.services.booking_service import BookingService
from app.services.event_service import EventService

# auto_error=False lets us return our own 401 body ({"detail": ...}) instead of FastAPI's 403.
bearer_scheme = HTTPBearer(auto_error=False)


def get_user_repository(db: Session = Depends(get_db)) -> UserRepository:
    return UserRepository(db)


def get_auth_service(users: UserRepository = Depends(get_user_repository)) -> AuthService:
    return AuthService(users)


def get_unit_of_work(db: Session = Depends(get_db)) -> UnitOfWork:
    return UnitOfWork(db)


def get_event_repository(db: Session = Depends(get_db)) -> EventRepository:
    return EventRepository(db)


def get_booking_repository(db: Session = Depends(get_db)) -> BookingRepository:
    return BookingRepository(db)


def get_event_service(
    events: EventRepository = Depends(get_event_repository),
    bookings: BookingRepository = Depends(get_booking_repository),
    uow: UnitOfWork = Depends(get_unit_of_work),
) -> EventService:
    return EventService(events, bookings, uow)


def get_booking_service(
    events: EventRepository = Depends(get_event_repository),
    bookings: BookingRepository = Depends(get_booking_repository),
    uow: UnitOfWork = Depends(get_unit_of_work),
) -> BookingService:
    return BookingService(events, bookings, uow)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    users: UserRepository = Depends(get_user_repository),
) -> User:
    """The user behind the `Authorization: Bearer <token>` header, or 401."""
    if credentials is None:
        raise UnauthorizedError("Not authenticated")
    user = users.get_by_id(decode_access_token(credentials.credentials))
    if user is None:  # valid token, but the account no longer exists
        raise UnauthorizedError("Not authenticated")
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    """Like get_current_user, but only for admins (403 for everyone else)."""
    if user.role != UserRole.ADMIN:
        raise ForbiddenError("Admin access required")
    return user
