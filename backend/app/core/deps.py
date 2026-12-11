"""FastAPI dependencies that build the object graph (session -> repository -> service)
and resolve the logged-in user from the bearer token."""
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.errors import ForbiddenError, UnauthorizedError
from app.core.security import decode_access_token
from app.database import get_db
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService

# auto_error=False lets us return our own 401 body ({"detail": ...}) instead of FastAPI's 403.
bearer_scheme = HTTPBearer(auto_error=False)


def get_user_repository(db: Session = Depends(get_db)) -> UserRepository:
    return UserRepository(db)


def get_auth_service(users: UserRepository = Depends(get_user_repository)) -> AuthService:
    return AuthService(users)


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
