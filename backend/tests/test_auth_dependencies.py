"""get_current_user and require_admin, tested on a tiny throwaway app."""
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.deps import get_current_user, require_admin
from app.core.errors import register_error_handlers
from app.core.security import create_access_token, hash_password
from app.database import get_db
from app.models.user import User, UserRole


@pytest.fixture
def probe(db_session):
    app = FastAPI()
    register_error_handlers(app)

    @app.get("/me")
    def me(user: User = Depends(get_current_user)):
        return {"id": user.id, "role": user.role}

    @app.get("/admin-only")
    def admin_only(user: User = Depends(require_admin)):
        return {"id": user.id}

    app.dependency_overrides[get_db] = lambda: db_session
    return TestClient(app)


def make_user(db_session, email, role):
    user = User(name="T", email=email, password_hash=hash_password("password123"), role=role)
    db_session.add(user)
    db_session.commit()
    return user


def bearer(user):
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


def test_missing_token_is_unauthorized(probe):
    response = probe.get("/me")

    assert response.status_code == 401
    assert response.json()["detail"] == "Not authenticated"


def test_invalid_token_is_unauthorized(probe):
    response = probe.get("/me", headers={"Authorization": "Bearer garbage"})

    assert response.status_code == 401


def test_valid_token_resolves_the_user(probe, db_session):
    user = make_user(db_session, "a@example.com", UserRole.USER)

    response = probe.get("/me", headers=bearer(user))

    assert response.status_code == 200
    assert response.json() == {"id": user.id, "role": "user"}


def test_token_for_a_deleted_user_is_unauthorized(probe):
    response = probe.get("/me", headers={"Authorization": f"Bearer {create_access_token(9999)}"})

    assert response.status_code == 401


def test_regular_user_is_forbidden_from_admin_routes(probe, db_session):
    user = make_user(db_session, "a@example.com", UserRole.USER)

    response = probe.get("/admin-only", headers=bearer(user))

    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_admin_can_use_admin_routes(probe, db_session):
    admin = make_user(db_session, "admin@example.com", UserRole.ADMIN)

    response = probe.get("/admin-only", headers=bearer(admin))

    assert response.status_code == 200


def test_admin_route_without_a_token_is_unauthorized(probe):
    assert probe.get("/admin-only").status_code == 401
