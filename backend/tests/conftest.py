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
