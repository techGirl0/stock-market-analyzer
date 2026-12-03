# Test Document — WolfStreet Signal

*RUP test artifact. Strategy, levels, suites and results for the system as
delivered in the project period. Counts current as of 2026-12-04.*

## 1. Test strategy

Testing follows the layering of the system: pure financial and guardrail
logic is verified with fast deterministic unit tests; the HTTP API and its
persistence are verified with integration tests against a real database
engine; external providers are verified with contract tests against recorded
real responses; and each use case is verified end-to-end with BDD acceptance
scenarios in Gherkin. Everything that must hold for every change — style,
types, the OpenAPI contract, secret hygiene — runs automatically in CI on
every pull request and every push to `main`.

Two principles govern the suite:

1. **Determinism over luck:** no test talks to a live external service. The
   market-data provider is the demo connector or a recorded-response replay;
   the LLM is a fake with canned outputs. Provider behavior is additionally
   pinned by contract tests using real recorded responses (SCRUM-119).
2. **Explicit unavailability:** tests assert that missing data is *reported*
   (score `null`, `availability: "unavailable"`), never defaulted or invented.

## 2. Test levels and suites

### 2.1 Unit and integration tests — `backend/tests` (pytest)

**80 tests** (78 pass locally; the 2 PostgreSQL migration tests run in CI
against a real Postgres service via `TEST_DATABASE_URL`).

| Area | What is verified | Representative suites |
|---|---|---|
| Financial model | Risk-score weights and labels, volatility, 52-week position, drawdown, liquidity, lognormal scenarios with hand-computed expected values | `test_analysis.py` |
| AI services | Research brief structure, chat answers grounded in the data block, prompt truncation, guardrail refusals, figure-mismatch filtering | `test_research.py` |
| AI transport | Groq connector retry/backoff, 429 mapping, key hygiene (the API key never appears in logs or error bodies) | `test_llm_key_hygiene.py`, `test_research.py` |
| CRUD + persistence | Watchlist, portfolio (incl. valuation with unavailable prices), alerts (idempotent evaluation, bounded retries), auth (argon2 hashing, JWT, refresh rotation, account deletion cascade) | `test_watchlists.py`, `test_portfolios.py`, `test_alerts.py`, `test_auth.py` |
| Provider boundary | Cache freshness and stale-serving, request budget, ticker validation; yfinance adapter against recorded real responses | `test_instruments.py`, `test_yfinance_connector.py` (17 contract tests) |
| Database schema | Alembic migrations produce the expected PostgreSQL schema; user deletion cascades across all eight tables | `test_postgres_models.py` (runs in CI with a real Postgres) |

### 2.2 BDD acceptance tests — `features/` (behave + Gherkin)

**12 feature files, 36 scenarios (3 per use case: happy path + two unhappy
paths), 219 steps** — one feature per delivered use case: register, login,
logout, delete account, search, watchlist, portfolio, risk score, volatility
forecast, scenario analysis, research brief, AI chat. Steps drive the real
HTTP API; provider behavior is swapped per scenario through the connector
interface (e.g. a no-price connector for the "data unavailable" scenarios).
A screencast of the suite running is published on the team test blog
(SCRUM-88).

### 2.3 Frontend checks — `frontend/` (npm scripts)

`npm run lint` (ESLint), `npm run type-check` (tsc, no emitted JS), and
`npm run build` (full Next.js production build). Added to CI in SCRUM-129
(PR #64).

### 2.4 Contract and hygiene gates

- **OpenAPI freshness:** CI regenerates the spec from the FastAPI app and
  diffs it against the committed `frontend/openapi.json` — the generated
  typed client can never drift from the backend.
- **Secret scanning:** gitleaks over the full history on every PR and push.
- **Dependency auditing:** `pip-audit` over the backend requirements.

## 3. Where tests run

GitHub Actions, three jobs on every pull request and push to `main`:

| Job | Steps |
|---|---|
| `backend` | ruff, mypy, pytest (with a PostgreSQL 17.5 service), OpenAPI freshness, behave, pip-audit |
| `frontend` | Node 22: npm ci, lint, type-check, production build |
| `secret-scan` | gitleaks (full history) |

All three jobs were green on `main` at the time of writing. Deployment to
Railway is automated on merge to `main` (`deploy-railway.yml`).

## 4. Results and current status

- pytest: **80 tests, all passing** (CI, against real PostgreSQL)
- behave: **36/36 scenarios passing**
- gitleaks / pip-audit: clean
- Frontend lint / type-check / build: clean

## 5. Deliberately not covered (honest scope)

- Live third-party outages (Groq, Yahoo) are not tested live; they are
  covered by the provider-boundary tests (stale-serving, budget, readable
  error translation) and by the explicit-unavailability design.
- Load and performance testing is out of scope for the course project.
- The frontend is type- and build-checked but has no component test suite;
  its behavior is exercised by the BDD scenarios at the API level and by the
  live deployment.
