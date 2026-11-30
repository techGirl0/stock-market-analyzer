"""
SCRUM-67: portfolio CRUD and holdings valuation on SQLAlchemy.
Covers CRUD, valuation with a fake provider, unavailable price,
per-user isolation and cascade on account deletion.
"""

import pytest

from app.dependencies import get_instrument_service
from app.main import app
from tests.fakes import StubInstrumentService, unavailable_quote
from tests.support import headers, register


def test_portfolio_crud_and_valuation(api_client):
    token = register(api_client)
    auth = headers(token)

    created = api_client.post("/api/v1/portfolios", headers=auth, json={"name": "Growth"})
    assert created.status_code == 201
    portfolio_id = created.json()["id"]
    assert created.json()["total_value"] is None

    added = api_client.post(
        f"/api/v1/portfolios/{portfolio_id}/holdings",
        headers=auth,
        json={"symbol": "aapl", "quantity": 10},
    )
    assert added.status_code == 201
    holding = added.json()
    assert holding["current_price"] is not None
    assert holding["current_value"] == pytest.approx(holding["current_price"] * 10)
    assert holding["price_source"] == "demo"
    assert holding["price_as_of"] is not None
    holding_id = holding["id"]

    duplicate = api_client.post(
        f"/api/v1/portfolios/{portfolio_id}/holdings",
        headers=auth,
        json={"symbol": "AAPL", "quantity": 5},
    )
    assert duplicate.status_code == 409

    fetched = api_client.get(f"/api/v1/portfolios/{portfolio_id}", headers=auth)
    assert fetched.status_code == 200
    body = fetched.json()
    assert len(body["holdings"]) == 1
    assert body["total_value"] == pytest.approx(body["holdings"][0]["current_value"])
    assert body["value_as_of"] is not None

    listed = api_client.get("/api/v1/portfolios", headers=auth)
    assert listed.status_code == 200
    assert listed.json()[0]["id"] == portfolio_id

    assert api_client.delete(
        f"/api/v1/portfolios/{portfolio_id}/holdings/{holding_id}", headers=auth
    ).status_code == 204
    assert api_client.delete(f"/api/v1/portfolios/{portfolio_id}", headers=auth).status_code == 204
    assert api_client.get(f"/api/v1/portfolios/{portfolio_id}", headers=auth).status_code == 404


def test_portfolio_unavailable_price_is_reported_not_defaulted(api_client):
    token = register(api_client, "unavailable@example.com")
    auth = headers(token)
    app.dependency_overrides[get_instrument_service] = lambda: StubInstrumentService(quote=unavailable_quote())
    try:
        portfolio_id = api_client.post("/api/v1/portfolios", headers=auth, json={"name": "Flat"}).json()["id"]
        added = api_client.post(
            f"/api/v1/portfolios/{portfolio_id}/holdings",
            headers=auth,
            json={"symbol": "AAPL", "quantity": 3},
        )
        assert added.status_code == 201
        holding = added.json()
        assert holding["current_price"] is None
        assert holding["current_value"] is None

        fetched = api_client.get(f"/api/v1/portfolios/{portfolio_id}", headers=auth).json()
        assert fetched["total_value"] is None
        assert fetched["value_as_of"] is None
    finally:
        app.dependency_overrides.pop(get_instrument_service, None)


def test_portfolio_isolation_and_authentication(api_client):
    first = register(api_client, "owner@example.com")
    second = register(api_client, "intruder@example.com")
    portfolio_id = api_client.post(
        "/api/v1/portfolios", headers=headers(first), json={"name": "Private"}
    ).json()["id"]

    assert api_client.get(f"/api/v1/portfolios/{portfolio_id}", headers=headers(second)).status_code == 404
    assert api_client.delete(f"/api/v1/portfolios/{portfolio_id}", headers=headers(second)).status_code == 404
    assert api_client.post(
        f"/api/v1/portfolios/{portfolio_id}/holdings",
        headers=headers(second),
        json={"symbol": "AAPL", "quantity": 1},
    ).status_code == 404
    assert api_client.get("/api/v1/portfolios").status_code == 401

    unknown = api_client.post(
        f"/api/v1/portfolios/{portfolio_id}/holdings",
        headers=headers(first),
        json={"symbol": "XXXX", "quantity": 1},
    )
    assert unknown.status_code == 404
    assert unknown.json()["error"]["message"] == 'Ticker "XXXX" was not found.'


def test_portfolio_cascade_on_account_deletion(api_client):
    token = register(api_client, "deleteme@example.com")
    auth = headers(token)
    portfolio_id = api_client.post("/api/v1/portfolios", headers=auth, json={"name": "Doomed"}).json()["id"]
    api_client.post(
        f"/api/v1/portfolios/{portfolio_id}/holdings",
        headers=auth,
        json={"symbol": "AAPL", "quantity": 2},
    )

    assert api_client.delete("/api/v1/auth/me", headers=auth).status_code == 204

    # a fresh account on the same email starts with zero portfolios; the ORM
    # cascade itself is covered against real Postgres in test_postgres_models.py.
    fresh = register(api_client, "deleteme@example.com")
    listed = api_client.get("/api/v1/portfolios", headers=headers(fresh))
    assert listed.status_code == 200
    assert listed.json() == []
