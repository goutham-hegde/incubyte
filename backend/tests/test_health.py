"""The health endpoint lets deploy platforms and the frontend check the API is up."""


def test_health_returns_ok(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
