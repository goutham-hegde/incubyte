"""POST /api/auth/login"""
import jwt

from app.config import settings

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"


def register(client, email="asha@example.com", password="password123"):
    client.post(REGISTER_URL, json={"name": "Asha Rao", "email": email, "password": password})


def test_login_returns_a_bearer_token_and_the_user(client):
    register(client)

    response = client.post(LOGIN_URL, json={"email": "asha@example.com", "password": "password123"})

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == "asha@example.com"
    assert body["user"]["role"] == "user"
    assert "password_hash" not in body["user"]


def test_login_token_identifies_the_user(client):
    register(client)

    body = client.post(LOGIN_URL, json={"email": "asha@example.com", "password": "password123"}).json()

    claims = jwt.decode(body["access_token"], settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    assert claims["sub"] == str(body["user"]["id"])
    assert "exp" in claims


def test_login_ignores_email_letter_case(client):
    register(client)

    response = client.post(LOGIN_URL, json={"email": "ASHA@Example.com", "password": "password123"})

    assert response.status_code == 200


def test_login_rejects_a_wrong_password(client):
    register(client)

    response = client.post(LOGIN_URL, json={"email": "asha@example.com", "password": "wrong-password"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"


def test_login_gives_the_same_error_for_an_unknown_email(client):
    """The message must not reveal whether an account exists."""
    response = client.post(LOGIN_URL, json={"email": "nobody@example.com", "password": "password123"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password"


def test_login_rejects_missing_fields(client):
    response = client.post(LOGIN_URL, json={"email": "asha@example.com"})

    assert response.status_code == 422
