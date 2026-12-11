"""Unit tests for password hashing."""
from app.core.security import hash_password, verify_password


def test_hash_is_not_the_plain_password():
    assert hash_password("password123") != "password123"


def test_correct_password_verifies():
    assert verify_password("password123", hash_password("password123")) is True


def test_wrong_password_does_not_verify():
    assert verify_password("wrong-password", hash_password("password123")) is False


def test_same_password_gets_a_different_hash_each_time():
    """A random salt means identical passwords never produce identical hashes."""
    assert hash_password("password123") != hash_password("password123")


# ---- JWT access tokens ------------------------------------------------------
from datetime import timedelta  # noqa: E402

import jwt  # noqa: E402
import pytest  # noqa: E402

from app.config import settings  # noqa: E402
from app.core.errors import UnauthorizedError  # noqa: E402
from app.core.security import create_access_token, decode_access_token  # noqa: E402


def test_token_round_trips_the_user_id():
    token = create_access_token(42)

    assert decode_access_token(token) == 42


def test_expired_token_is_rejected():
    token = create_access_token(42, expires_delta=timedelta(seconds=-1))

    with pytest.raises(UnauthorizedError):
        decode_access_token(token)


def test_token_signed_with_another_secret_is_rejected():
    forged = jwt.encode({"sub": "42"}, "another-secret-that-is-at-least-32-bytes-long", algorithm=settings.jwt_algorithm)

    with pytest.raises(UnauthorizedError):
        decode_access_token(forged)


def test_garbage_token_is_rejected():
    with pytest.raises(UnauthorizedError):
        decode_access_token("not.a.token")
