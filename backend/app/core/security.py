"""Password hashing (bcrypt). JWT helpers are added alongside when login is built."""
import bcrypt

# bcrypt only uses the first 72 bytes of a password, so longer ones are rejected up front.
MAX_PASSWORD_BYTES = 72


def hash_password(password: str) -> str:
    """Return a salted bcrypt hash; the same password hashes differently every time."""
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
