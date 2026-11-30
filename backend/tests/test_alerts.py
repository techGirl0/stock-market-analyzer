"""
SCRUM-68: price alerts, in-app notifications and the evaluation worker on
SQLAlchemy. Fake provider, fake clock; no network calls.
"""

import asyncio
from datetime import datetime, timezone
from uuid import uuid4

from app.services.alerts import AlertService
from tests.fakes import StubInstrumentService, fixed_quote, unavailable_quote
from tests.support import headers, register, session_factory


def _evaluate(engine, instruments, **kwargs) -> int:
    """Run one evaluation cycle against the test engine with a fake provider."""

    async def _run() -> int:
        async with session_factory(engine)() as session:
            service = AlertService(session, instruments)
            return await service.evaluate_active(**kwargs)

    return asyncio.run(_run())


def test_alert_crud_and_isolation(api_client):
    token = register(api_client)
    auth = headers(token)

    created = api_client.post(
        "/api/v1/alerts",
        headers=auth,
        json={"symbol": "aapl", "operator": "above", "threshold": 100},
    )
    assert created.status_code == 201
    alert = created.json()
    assert alert["symbol"] == "AAPL"
    assert alert["active"] is True
    alert_id = alert["id"]

    listed = api_client.get("/api/v1/alerts", headers=auth)
    assert listed.status_code == 200
    assert listed.json()[0]["id"] == alert_id

    unknown = api_client.post(
        "/api/v1/alerts",
        headers=auth,
        json={"symbol": "XXXX", "operator": "above", "threshold": 1},
    )
    assert unknown.status_code == 404

    other = register(api_client, "other@example.com")
    assert api_client.get("/api/v1/alerts", headers=headers(other)).json() == []
    assert api_client.delete(f"/api/v1/alerts/{alert_id}", headers=headers(other)).status_code == 404
    assert api_client.delete(f"/api/v1/alerts/{alert_id}", headers=auth).status_code == 204
    assert api_client.get("/api/v1/alerts", headers=auth).json() == []


def test_evaluation_creates_exactly_one_notification(api_client, test_engine):
    token = register(api_client)
    auth = headers(token)
    api_client.post(
        "/api/v1/alerts",
        headers=auth,
        json={"symbol": "AAPL", "operator": "above", "threshold": 100},
    )

    fake = StubInstrumentService(quote=fixed_quote(price=150.0))
    fixed_clock = lambda: datetime(2026, 11, 26, 12, 0, tzinfo=timezone.utc)  # noqa: E731

    first = _evaluate(test_engine, fake, clock=fixed_clock, max_attempts=1, backoff_base_seconds=0)
    second = _evaluate(test_engine, fake, clock=fixed_clock, max_attempts=1, backoff_base_seconds=0)
    assert first == 1
    assert second == 0, "re-evaluation at the same price must not notify again"

    notifications = api_client.get("/api/v1/alerts/notifications", headers=auth)
    assert notifications.status_code == 200
    body = notifications.json()
    assert len(body) == 1
    delivery = body[0]
    assert delivery["triggered_price"] == 150.0
    assert delivery["read"] is False
    # the fake clock controls the delivery time (sqlite returns it naive)
    assert delivery["delivered_at"].startswith("2026-11-26T12:00:00")
    message = delivery["message"]
    assert "AAPL" in message and "above" in message and "$100.00" in message
    assert "buy" not in message.lower() and "sell" not in message.lower()

    marked = api_client.post(f"/api/v1/alerts/notifications/{delivery['id']}/read", headers=auth)
    assert marked.status_code == 200
    assert marked.json()["read"] is True
    assert api_client.get("/api/v1/alerts/notifications", headers=auth).json()[0]["read"] is True


def test_unmet_condition_never_notifies(api_client, test_engine):
    token = register(api_client)
    auth = headers(token)
    api_client.post(
        "/api/v1/alerts",
        headers=auth,
        json={"symbol": "AAPL", "operator": "above", "threshold": 100},
    )

    unmet = StubInstrumentService(quote=fixed_quote(price=50.0))
    assert _evaluate(test_engine, unmet, max_attempts=1, backoff_base_seconds=0) == 0
    assert api_client.get("/api/v1/alerts/notifications", headers=auth).json() == []


def test_provider_failure_and_unavailable_price_never_notify(api_client, test_engine):
    token = register(api_client)
    auth = headers(token)
    api_client.post(
        "/api/v1/alerts",
        headers=auth,
        json={"symbol": "AAPL", "operator": "above", "threshold": 100},
    )

    # provider raises every time: bounded retries, then skipped
    failing = StubInstrumentService(error=RuntimeError("provider down"))
    assert _evaluate(test_engine, failing, max_attempts=2, backoff_base_seconds=0) == 0
    assert failing.quote_calls == 2, "must retry with bounded attempts"

    # quote present but price unavailable: skipped immediately
    unavailable = StubInstrumentService(quote=unavailable_quote())
    assert _evaluate(test_engine, unavailable, max_attempts=2, backoff_base_seconds=0) == 0
    assert unavailable.quote_calls == 1

    assert api_client.get("/api/v1/alerts/notifications", headers=auth).json() == []


def test_notification_isolation(api_client):
    token = register(api_client)
    other = register(api_client, "other@example.com")
    auth = headers(token)
    assert api_client.get("/api/v1/alerts/notifications", headers=headers(other)).json() == []
    assert api_client.post(
        f"/api/v1/alerts/notifications/{uuid4()}/read", headers=auth
    ).status_code == 404
