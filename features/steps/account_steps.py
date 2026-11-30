"""Step definitions for December Account Use Cases (Register, Login, Logout, Delete Account)."""

import asyncio
from uuid import uuid4

from behave import given, then, when
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models.alert import PriceAlert
from app.models.portfolio import Portfolio
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.models.watchlist import Watchlist


def _scenario_email(context, raw_email: str) -> str:
    """Scope valid emails per scenario so repeated runs in one DB never collide."""
    if "@" not in raw_email:
        return raw_email
    if not hasattr(context, "email_map"):
        context.email_map = {}
    if raw_email not in context.email_map:
        local, domain = raw_email.split("@", 1)
        context.email_map[raw_email] = f"{local}-{uuid4().hex[:8]}@{domain}"
    return context.email_map[raw_email]


def _run_db(context, coro):
    factory = async_sessionmaker(context.engine, expire_on_commit=False, class_=AsyncSession)

    async def _runner():
        async with factory() as session:
            return await coro(session)

    return asyncio.run(_runner())


# ==============================================================================
# SHARED ACCOUNT PAGE & STATE STEPS
# ==============================================================================


@given('I am on the "register" page')
def step_impl_on_register_page(context):
    context.current_page = "register"


@given('I am on the "login" page')
def step_impl_on_login_page(context):
    context.current_page = "login"


@given("I am not signed in")
def step_impl_not_signed_in(context):
    context.auth = {}
    context.logged_in = False
    context.refresh_token = None


@given('an account already exists with email "{email}" and password "{password}"')
def step_impl_account_exists(context, email, password):
    scoped_email = _scenario_email(context, email)
    response = context.client.post(
        "/api/v1/auth/register",
        json={"email": scoped_email, "password": password},
    )
    assert response.status_code == 201, response.text


# ==============================================================================
# REGISTER ACCOUNT STEPS
# ==============================================================================


@when('I submit registration with email "{email}" and password "{password}"')
def step_impl_submit_registration(context, email, password):
    scoped_email = _scenario_email(context, email)
    context.registered_email = scoped_email
    context.registered_password = password
    context.last_response = context.client.post(
        "/api/v1/auth/register",
        json={"email": scoped_email, "password": password},
    )


@then("my account should be created and I should receive authentication tokens")
def step_impl_verify_registered(context):
    resp = context.last_response
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["token_type"] == "bearer"


@then("my password should be stored hashed rather than in plain text")
def step_impl_verify_hashed_password(context):
    async def _get_user(session: AsyncSession) -> User | None:
        return await session.scalar(
            select(User).where(User.email == context.registered_email.strip().lower())
        )

    user = _run_db(context, _get_user)
    assert user is not None, "registered user not found in database"
    assert user.password_hash
    assert user.password_hash != context.registered_password
    assert context.registered_password not in user.password_hash


@then("registration should fail with a validation error")
def step_impl_verify_register_validation_error(context):
    resp = context.last_response
    assert resp.status_code == 422, resp.text
    assert resp.json()["error"]["code"] == "validation_error"


@then("registration should fail with a conflict error")
def step_impl_verify_register_conflict_error(context):
    resp = context.last_response
    assert resp.status_code == 409, resp.text
    assert resp.json()["error"]["code"] == "resource_conflict"


# ==============================================================================
# LOG IN STEPS
# ==============================================================================


@when('I log in with email "{email}" and password "{password}"')
def step_impl_submit_login(context, email, password):
    scoped_email = _scenario_email(context, email)
    context.last_response = context.client.post(
        "/api/v1/auth/login",
        json={"email": scoped_email, "password": password},
    )


@then("I should be authenticated with access and refresh tokens")
def step_impl_verify_logged_in(context):
    resp = context.last_response
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["access_token"]
    assert body["refresh_token"]
    check = context.client.get(
        "/api/v1/watchlists",
        headers={"Authorization": f"Bearer {body['access_token']}"},
    )
    assert check.status_code == 200, check.text


@then("login should fail with an invalid credentials error")
def step_impl_verify_login_failed(context):
    resp = context.last_response
    assert resp.status_code == 401, resp.text
    assert resp.json()["error"]["code"] == "invalid_credentials"


# ==============================================================================
# LOG OUT STEPS
# ==============================================================================


@when("I log out of my account")
def step_impl_logout(context):
    context.last_response = context.client.post(
        "/api/v1/auth/logout",
        headers=context.auth,
        json={"refresh_token": context.refresh_token},
    )


@then("the logout should succeed")
def step_impl_verify_logout_success(context):
    assert context.last_response.status_code == 204, context.last_response.text


@then("my refresh token should no longer be accepted")
def step_impl_verify_refresh_revoked(context):
    resp = context.client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": context.refresh_token},
    )
    assert resp.status_code == 401, resp.text
    assert resp.json()["error"]["code"] == "authentication_required"


@when("I attempt to log out without valid authentication")
def step_impl_logout_unauthenticated(context):
    context.last_response = context.client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": "x" * 32},
    )


@when('I attempt to log out with an invalid refresh token "{token}"')
def step_impl_logout_invalid_refresh(context, token):
    context.last_response = context.client.post(
        "/api/v1/auth/logout",
        headers=context.auth,
        json={"refresh_token": token},
    )


@then("the request should be rejected as unauthenticated")
def step_impl_verify_unauthenticated(context):
    resp = context.last_response
    assert resp.status_code == 401, resp.text
    assert resp.json()["error"]["code"] == "authentication_required"


@then("the request should fail with a validation error")
def step_impl_verify_request_validation_error(context):
    resp = context.last_response
    assert resp.status_code == 422, resp.text
    assert resp.json()["error"]["code"] == "validation_error"


# ==============================================================================
# DELETE ACCOUNT STEPS
# ==============================================================================


@given("I have a watchlist, a portfolio, and a price alert")
def step_impl_seed_user_resources(context):
    async def _get_user_id(session: AsyncSession):
        return await session.scalar(select(User.id).where(User.email == context.email))

    context.user_id = _run_db(context, _get_user_id)
    assert context.user_id is not None

    wl = context.client.post(
        "/api/v1/watchlists", headers=context.auth, json={"name": "Temp"}
    )
    assert wl.status_code == 201, wl.text
    wl_item = context.client.post(
        f"/api/v1/watchlists/{wl.json()['id']}/items",
        headers=context.auth,
        json={"symbol": "AAPL"},
    )
    assert wl_item.status_code == 201, wl_item.text

    pf = context.client.post(
        "/api/v1/portfolios", headers=context.auth, json={"name": "Temp"}
    )
    assert pf.status_code == 201, pf.text
    pf_item = context.client.post(
        f"/api/v1/portfolios/{pf.json()['id']}/holdings",
        headers=context.auth,
        json={"symbol": "AAPL", "quantity": 5.0},
    )
    assert pf_item.status_code == 201, pf_item.text

    al = context.client.post(
        "/api/v1/alerts",
        headers=context.auth,
        json={"symbol": "AAPL", "operator": "above", "threshold": 500.0},
    )
    assert al.status_code == 201, al.text


@when("I delete my account")
def step_impl_delete_account(context):
    context.last_response = context.client.delete(
        "/api/v1/auth/me", headers=context.auth
    )


@when("I attempt to delete my account without authentication")
def step_impl_delete_account_unauthenticated(context):
    context.last_response = context.client.delete("/api/v1/auth/me")


@then("the account deletion should succeed")
def step_impl_verify_delete_success(context):
    assert context.last_response.status_code == 204, context.last_response.text


@then("my previous access token should be rejected")
def step_impl_verify_token_rejected_after_delete(context):
    wl = context.client.get("/api/v1/watchlists", headers=context.auth)
    assert wl.status_code == 401, wl.text
    assert wl.json()["error"]["code"] == "authentication_required"

    me = context.client.delete("/api/v1/auth/me", headers=context.auth)
    assert me.status_code == 401, me.text
    assert me.json()["error"]["code"] == "authentication_required"


@then("I should no longer be able to log in with the deleted credentials")
def step_impl_verify_login_rejected_after_delete(context):
    resp = context.client.post(
        "/api/v1/auth/login",
        json={"email": context.email, "password": context.password},
    )
    assert resp.status_code == 401, resp.text
    assert resp.json()["error"]["code"] == "invalid_credentials"


@then("all of my watchlists, portfolios, and alerts should be removed from the database")
def step_impl_verify_cascade_cleanup(context):
    async def _counts(session: AsyncSession) -> dict[str, int]:
        uid = context.user_id
        return {
            "users": await session.scalar(select(func.count()).select_from(User).where(User.id == uid)) or 0,
            "watchlists": await session.scalar(select(func.count()).select_from(Watchlist).where(Watchlist.user_id == uid)) or 0,
            "portfolios": await session.scalar(select(func.count()).select_from(Portfolio).where(Portfolio.user_id == uid)) or 0,
            "alerts": await session.scalar(select(func.count()).select_from(PriceAlert).where(PriceAlert.user_id == uid)) or 0,
            "refresh_tokens": await session.scalar(select(func.count()).select_from(RefreshToken).where(RefreshToken.user_id == uid)) or 0,
        }

    counts = _run_db(context, _counts)
    assert all(count == 0 for count in counts.values()), counts
