from sqlalchemy.exc import IntegrityError

from app.core.errors import ConflictError
from app.core.security import hash_password
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserCreate

EMAIL_TAKEN = "An account with this email already exists"


class AuthService:
    """Business rules for accounts (registration now; login is added next)."""

    def __init__(self, users: UserRepository) -> None:
        self._users = users

    def register(self, data: UserCreate) -> User:
        email = data.email.lower()
        if self._users.get_by_email(email):
            raise ConflictError(EMAIL_TAKEN)

        user = User(
            name=data.name,
            email=email,
            password_hash=hash_password(data.password),
            role=UserRole.USER,  # admins are created by the seed script, never via the API
        )
        try:
            return self._users.add(user)
        except IntegrityError as error:  # two registrations raced past the check above
            raise ConflictError(EMAIL_TAKEN) from error
