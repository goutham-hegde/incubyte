from sqlalchemy.exc import IntegrityError

from app.core.errors import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserCreate

EMAIL_TAKEN = "An account with this email already exists"
# One message for "no such user" and "wrong password" so the API never reveals which accounts exist.
BAD_CREDENTIALS = "Incorrect email or password"


class AuthService:
    """Business rules for accounts: registration, admin creation and login."""

    def __init__(self, users: UserRepository) -> None:
        self._users = users

    def register(self, data: UserCreate) -> User:
        """Public sign-up: always creates a regular user."""
        return self._create(data.name, data.email, data.password, UserRole.USER)

    def create_admin(self, name: str, email: str, password: str) -> User:
        """Used only by the seed script; there is deliberately no API route for this."""
        return self._create(name, email, password, UserRole.ADMIN)

    def login(self, email: str, password: str) -> tuple[str, User]:
        """Check credentials and return (access_token, user)."""
        user = self._users.get_by_email(email.lower())
        if user is None or not verify_password(password, user.password_hash):
            raise UnauthorizedError(BAD_CREDENTIALS)
        return create_access_token(user.id), user

    def _create(self, name: str, email: str, password: str, role: UserRole) -> User:
        email = email.lower()
        if self._users.get_by_email(email):
            raise ConflictError(EMAIL_TAKEN)

        user = User(name=name.strip(), email=email, password_hash=hash_password(password), role=role)
        try:
            return self._users.add(user)
        except IntegrityError as error:  # two registrations raced past the check above
            raise ConflictError(EMAIL_TAKEN) from error
