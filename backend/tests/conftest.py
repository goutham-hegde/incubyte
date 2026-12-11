"""Shared pytest fixtures.

Tests run against a real SQLite *file* (not an in-memory database), as the assessment requires.
Tables are created before each test and dropped after it, so tests never see each other's data.
"""
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import models  # noqa: F401  (importing registers every table on Base.metadata)
from app.database import Base, get_db
from app.main import app

TEST_DB_PATH = "test_ticket_booking.db"
TEST_DB_URL = f"sqlite:///./{TEST_DB_PATH}"


@pytest.fixture(scope="session")
def engine():
    test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
    yield test_engine
    test_engine.dispose()
    if os.path.exists(TEST_DB_PATH):
        os.remove(TEST_DB_PATH)


@pytest.fixture
def db_session(engine):
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    yield session
    session.close()
    Base.metadata.drop_all(engine)


@pytest.fixture
def client(db_session):
    """A test client whose requests use the per-test database session."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


# ---- data builders ----------------------------------------------------------
import itertools  # noqa: E402
from decimal import Decimal  # noqa: E402

from app.core.security import create_access_token  # noqa: E402
from app.models.event import Event, EventCategory  # noqa: E402
from app.models.user import User, UserRole  # noqa: E402
from tests.helpers import future  # noqa: E402


@pytest.fixture
def make_user(db_session):
    """Insert a user straight into the database (fast: no password hashing)."""
    counter = itertools.count(1)

    def _make(role: UserRole = UserRole.USER, email: str | None = None, name: str = "Test User") -> User:
        number = next(counter)
        user = User(name=name, email=email or f"user{number}@example.com", password_hash="not-a-real-hash", role=role)
        db_session.add(user)
        db_session.commit()
        return user

    return _make


@pytest.fixture
def auth_headers():
    def _headers(user: User) -> dict[str, str]:
        return {"Authorization": f"Bearer {create_access_token(user.id)}"}

    return _headers


@pytest.fixture
def user(make_user):
    return make_user(UserRole.USER, email="asha@example.com", name="Asha")


@pytest.fixture
def other_user(make_user):
    return make_user(UserRole.USER, email="ravi@example.com", name="Ravi")


@pytest.fixture
def admin(make_user):
    return make_user(UserRole.ADMIN, email="admin@example.com", name="Admin")


@pytest.fixture
def user_headers(user, auth_headers):
    return auth_headers(user)


@pytest.fixture
def admin_headers(admin, auth_headers):
    return auth_headers(admin)


@pytest.fixture
def make_event(db_session):
    """Insert an event straight into the database; override any field by keyword."""
    counter = itertools.count(1)

    def _make(**overrides) -> Event:
        number = next(counter)
        fields = {
            "event_code": f"EVT-{number:03d}",
            "name": f"Event {number}",
            "venue": "Main Hall",
            "category": EventCategory.CONCERT,
            "starts_at": future(7),
            "ticket_price": Decimal("50.00"),
            "seats_available": 100,
        }
        fields.update(overrides)
        event = Event(**fields)
        db_session.add(event)
        db_session.commit()
        return event

    return _make
