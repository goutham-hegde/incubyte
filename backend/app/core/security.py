"""Password hashing (bcrypt) and JWT access tokens."""
from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.config import settings
from app.core.errors import UnauthorizedError

# bcrypt only uses the first 72 bytes of a password, so longer ones are rejected up front.
MAX_PASSWORD_BYTES = 72


def hash_password(password: str) -> str:
    """Return a salted bcrypt hash; the same password hashes differently every time."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def create_access_token(user_id: int, expires_delta: timedelta | None = None) -> str:
    """Create a signed JWT whose `sub` claim is the user id (JWT subjects must be strings)."""
    lifetime = expires_delta if expires_delta is not None else timedelta(minutes=settings.access_token_expire_minutes)
    claims = {"sub": str(user_id), "exp": datetime.now(UTC) + lifetime}
    return jwt.encode(claims, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> int:
    """Return the user id inside a valid token, or raise UnauthorizedError."""
    try:
        claims = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        return int(claims["sub"])
    except (jwt.PyJWTError, KeyError, ValueError) as error:
        raise UnauthorizedError("Invalid or expired token. Please log in again.") from error
