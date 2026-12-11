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
