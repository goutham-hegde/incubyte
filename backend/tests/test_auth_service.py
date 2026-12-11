"""Unit tests for AuthService using a fake repository (no HTTP, no database)."""
import pytest
from sqlalchemy.exc import IntegrityError

from app.core.errors import ConflictError
from app.schemas.user import UserCreate
from app.services.auth_service import AuthService


class RacingRepository:
    """Simulates two sign-ups with the same e-mail: the pre-check passes, but the insert collides."""

    def get_by_email(self, email):
        return None

    def add(self, user):
        raise IntegrityError("INSERT INTO users ...", {}, Exception("UNIQUE constraint failed"))


def test_register_reports_a_conflict_when_a_concurrent_signup_wins_the_race():
    service = AuthService(RacingRepository())
    data = UserCreate(name="Asha", email="asha@example.com", password="password123")

    with pytest.raises(ConflictError):
        service.register(data)
