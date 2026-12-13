"""Admins are created by a seed script, never through the public API."""
import pytest

from app.core.errors import ConflictError
from app.core.security import verify_password
from app.models.user import UserRole
from app.repositories.user_repository import UserRepository
from app.seed import seed_demo_accounts
from app.services.auth_service import AuthService


def test_create_admin_makes_a_user_with_the_admin_role(db_session):
    service = AuthService(UserRepository(db_session))

    admin = service.create_admin(name="Admin", email="Admin@Example.com", password="admin12345")

    assert admin.role == UserRole.ADMIN
    assert admin.email == "admin@example.com"
    assert verify_password("admin12345", admin.password_hash)


def test_create_admin_refuses_an_email_that_is_already_registered(db_session):
    service = AuthService(UserRepository(db_session))
    service.create_admin(name="Admin", email="admin@example.com", password="admin12345")

    with pytest.raises(ConflictError):
        service.create_admin(name="Admin 2", email="admin@example.com", password="admin12345")


def test_demo_accounts_are_one_admin_and_one_regular_user(db_session):
    users = UserRepository(db_session)

    seed_demo_accounts(AuthService(users))

    admin, user = users.get_by_email("admin@example.com"), users.get_by_email("asha@example.com")
    assert (admin.role, user.role) == (UserRole.ADMIN, UserRole.USER)
    assert verify_password("admin12345", admin.password_hash)
    assert verify_password("password123", user.password_hash)


def test_seeding_the_demo_accounts_twice_changes_nothing(db_session):
    service = AuthService(UserRepository(db_session))

    assert seed_demo_accounts(service) == ["admin@example.com", "asha@example.com"]
    assert seed_demo_accounts(service) == []
