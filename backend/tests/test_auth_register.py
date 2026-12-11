"""POST /api/auth/register"""

REGISTER_URL = "/api/auth/register"


def valid_payload(**overrides):
    payload = {"name": "Asha Rao", "email": "asha@example.com", "password": "password123"}
    payload.update(overrides)
    return payload


def test_register_creates_user_and_never_returns_the_password(client):
    response = client.post(REGISTER_URL, json=valid_payload())

    assert response.status_code == 201
    body = response.json()
    assert isinstance(body["id"], int)
    assert body["name"] == "Asha Rao"
    assert body["email"] == "asha@example.com"
    assert body["role"] == "user"
    assert "password" not in body
    assert "password_hash" not in body


def test_register_rejects_a_duplicate_email_with_conflict(client):
    client.post(REGISTER_URL, json=valid_payload())

    response = client.post(REGISTER_URL, json=valid_payload(name="Someone Else"))

    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_duplicate_email_check_ignores_letter_case(client):
    client.post(REGISTER_URL, json=valid_payload(email="Asha@Example.com"))

    response = client.post(REGISTER_URL, json=valid_payload(email="asha@example.com"))

    assert response.status_code == 409


def test_email_is_stored_in_lower_case(client):
    response = client.post(REGISTER_URL, json=valid_payload(email="Asha@Example.COM"))

    assert response.status_code == 201
    assert response.json()["email"] == "asha@example.com"


def test_register_rejects_a_password_shorter_than_8_characters(client):
    response = client.post(REGISTER_URL, json=valid_payload(password="short12"))

    assert response.status_code == 422


def test_register_rejects_a_password_longer_than_bcrypt_allows(client):
    response = client.post(REGISTER_URL, json=valid_payload(password="a" * 73))

    assert response.status_code == 422


def test_register_rejects_an_invalid_email(client):
    response = client.post(REGISTER_URL, json=valid_payload(email="not-an-email"))

    assert response.status_code == 422


def test_register_rejects_a_blank_name(client):
    response = client.post(REGISTER_URL, json=valid_payload(name="   "))

    assert response.status_code == 422


def test_register_rejects_missing_fields(client):
    response = client.post(REGISTER_URL, json={"email": "asha@example.com"})

    assert response.status_code == 422


def test_register_ignores_a_role_sent_by_the_client(client):
    """Nobody can make themselves an admin through the public endpoint."""
    response = client.post(REGISTER_URL, json=valid_payload(role="admin"))

    assert response.status_code == 201
    assert response.json()["role"] == "user"


def test_register_stores_a_hash_not_the_plain_password(client, db_session):
    from app.core.security import verify_password
    from app.models.user import User

    client.post(REGISTER_URL, json=valid_payload())

    user = db_session.query(User).one()
    assert user.password_hash != "password123"
    assert verify_password("password123", user.password_hash)
