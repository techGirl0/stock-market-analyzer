# Stock Market Analyzer — Software Architecture Document

## Table of Contents

- [1. Introduction](#1-introduction)
  - [1.1 Purpose](#11-purpose)
  - [1.2 Scope](#12-scope)
  - [1.3 Definitions, Acronyms and Abbreviations](#13-definitions-acronyms-and-abbreviations)
  - [1.4 References](#14-references)
  - [1.5 Overview](#15-overview)
- [2. Architectural Representation: MVC type](#2-architectural-representation-mvc-type)
  - [2.1 Historical prototype: Streamlit was not a clean MVC](#21-historical-prototype-streamlit-was-not-a-clean-mvc)
  - [2.2 Current design: Web MVC (Model 2, action-based)](#22-current-design-web-mvc-model-2-action-based-split-between-server-and-client)
  - [2.3 Differences between the prototype and current design](#23-differences-between-the-prototype-and-current-design)
  - [2.4 Frontend MVC (Next.js)](#24-frontend-mvc-nextjs)
- [3. Architectural Goals and Constraints](#3-architectural-goals-and-constraints)
  - [Technology Stack](#technology-stack)
- [4. Use-Case View](#4-use-case-view)
  - [4.1 Use-Case Realizations](#41-use-case-realizations)
- [5. Logical View](#5-logical-view)
  - [5.1 Overview](#51-overview)
  - [5.2 Architecturally Significant Design Packages](#52-architecturally-significant-design-packages)
- [6. Process View](#6-process-view)
- [7. Deployment View](#7-deployment-view)
  - [7.1 Current Deployment](#71-current-deployment)
  - [7.2 Planned Production Deployment](#72-planned-production-deployment)
  - [7.3 Components](#73-components)
  - [7.4 Startup Sequence (Docker Compose)](#74-startup-sequence-docker-compose)
  - [7.5 Configuration (Environment-Driven)](#75-configuration-environment-driven)
- [8. Implementation View](#8-implementation-view)
- [9. Data View](#9-data-view)
  - [9.1 Entity Relationship Diagram](#91-entity-relationship-diagram)
  - [9.2 DB Model Overview](#92-db-model-overview)
- [10. Size and Performance](#10-size-and-performance)
- [11. Quality](#11-quality)

---

## 1. Introduction

### 1.1 Purpose

This document provides a detailed overview of the software architecture of the **Stock Market Analyzer** (product name: *WolfStreet Signal*), an educational market-intelligence platform for retail investors and fintech learners.

It defines the architectural design, framework choices, logical structure, deployment view, and data model. The document serves as a technical reference for developers and maintainers, ensuring alignment with the [Software Requirements Specification](SoftwareRequirementsSpecification.md) (SRS).

### 1.2 Scope

This document describes the current implementation on `main`: a FastAPI REST backend and a Next.js 15 frontend deployed on Railway (`https://wolf-street-signal.up.railway.app`). The backend implements authentication (including account deletion), instruments, watchlists, portfolios, alerts, research briefs (including PDF export), chat, and analysis (`risk-v2`, `forecast-v2`); the frontend provides Linear-themed dark UI screens for search, stock dashboard, research brief (with `RiskPanel`, `ForecastPanel`, and GFM tables), AI chat (`/ai-chat`, `/stocks/[symbol]/chat`, floating widget `SCRUM-132`), watchlist CRUD (`/watchlist`), authentication (`/login`, `/register`, header account menu `SCRUM-141`), landing page (`/`, `SCRUM-131`), and Vision (`/vision`, `SCRUM-130`).

The `Manage portfolios (UI)` (`/portfolio`, `SCRUM-105`), `Manage price alerts (UI)`, `View candlestick graph`, `View event-driven news feed`, `Run backtest evaluation`, `AI learning & adaptive models`, `Mobile support`, and `Graphical UI & motion effects` capabilities belong to the Next Semester (not in demo) roadmap, while `Manage LLM` and `Manage stock data API` are Deferred (administration). Features from the next-semester pipeline (Redis Streams, TimescaleDB, and pgvector) are outside the current scope unless noted otherwise.

### 1.3 Definitions, Acronyms and Abbreviations

| Abbreviation | Description |
|---|---|
| API | Application Programming Interface |
| REST | Representational State Transfer |
| WS | WebSocket |
| JWT | JSON Web Token |
| ORM | Object Relational Mapper |
| SPA | Single Page Application |
| CI/CD | Continuous Integration / Continuous Deployment |
| SRS | Software Requirements Specification |
| SAD | Software Architecture Document |
| BDD | Behaviour-Driven Development |
| LLM | Large Language Model |
| CORS | Cross-Origin Resource Sharing |

### 1.4 References

| Title | Date | Publishing organization |
|---|:---:|---|
| [Stock Market Analyzer SRS](SoftwareRequirementsSpecification.md) | 2026-12-03 | WolfStreet Signal Team |
| [Live Deployment (Railway)](https://frontend-production-65a4088f.up.railway.app) | Live | WolfStreet Signal Team |
| [WolfStreet Signal Blog](https://wolfstreeetsignalblog.wordpress.com/) | Ongoing | WolfStreet Signal Team |
| [FastAPI Documentation](https://fastapi.tiangolo.com/) | Ongoing | Tiangolo / FastAPI community |
| [SQLAlchemy Documentation](https://docs.sqlalchemy.org/) | Ongoing | SQLAlchemy community |
| [Alembic Documentation](https://alembic.sqlalchemy.org/) | Ongoing | SQLAlchemy community |
| [Pydantic Documentation](https://docs.pydantic.dev/) | Ongoing | Pydantic community |
| [Next.js Documentation](https://nextjs.org/docs) | Ongoing | Vercel |

### 1.5 Overview

This document describes the layered backend architecture (FastAPI REST, service layer, connector abstractions, and SQLAlchemy persistence) and the Next.js frontend. Visual and conceptual breakdowns are provided for each view: logical, process, deployment, implementation, and data.

The key architectural elements are the **Provider Adapter pattern** (external data sources and LLM providers are swappable via Protocol interfaces), a **single SQLAlchemy persistence layer** (Alembic migrations manage the schema; PostgreSQL is used by Docker Compose and CI, while SQLite is the local no-Docker default), and the backend's layered MVC decomposition with a separate frontend.

---

## 2. Architectural Representation: MVC type

Wolf Street Signal has two active code bases:

1. **`backend/`**: the FastAPI backend, with its SQLAlchemy persistence layer
   and versioned Alembic migrations.
2. **`frontend/`**: the Next.js + React + TypeScript client, which consumes the
   backend API through a generated typed client.

An earlier **`ai_module/`** Streamlit prototype (research brief, risk score,
volatility forecast, scenarios, AI chat) was removed on 2026-11-26 after the
backend implemented every core feature it provided. The sections below
describe it in the past tense for architectural context.

### 2.1 Historical prototype: Streamlit was not a clean MVC

We want to be honest here: the prototype was built for speed, not for a clean
separation of concerns.

| File | Intended MVC role | What it really does |
|------|-------------------|---------------------|
| `ai_module/app.py` | View **and** Controller (mixed) | Draws the UI with Streamlit widgets (`st.sidebar`, `st.button`, tabs, charts) **and** handles the user input in the same script: it reads the ticker, checks which feature was chosen, calls `run_pipeline()` and caches results in `st.session_state`. |
| `ai_module/stock_data.py` | Model | Fetches market data from yfinance and computes the numbers: `run_pipeline()`, `validate_ticker()`, `_compute_risk_score()`, `_compute_scenarios()`. |
| `ai_module/ai_engine.py` | Service (outside MVC) | Wraps the Groq LLM API and turns Model data into text: `generate_research_brief()`, `get_risk_explanation()`, `chat_with_ai()`, and so on. |

This happens because Streamlit re-runs the whole script from top to bottom on
every user interaction. There is no separate controller object or routing
step, so view code and control flow end up in the same file. The prototype has
a **separate Model**, but View and Controller are **merged**. That is close to
the "Model 1 / page-centric" style, not a real MVC. Most of the code is plain
functions, so a generated class diagram of `ai_module` would be almost empty.

### 2.2 Current design: Web MVC (Model 2, action-based), split between server and client

The FastAPI backend is our MVC design, and the class diagram in section 5.2 is
generated from it.

| MVC role | Where it lives | Technology | Example (Watchlist CRUD) |
|----------|----------------|------------|--------------------------|
| **Controller** | `backend/app/controllers/` | FastAPI `APIRouter` | `controllers/watchlists.py`: `POST /watchlists`, `GET /watchlists/{id}`, `POST /watchlists/{id}/items`, ... Each endpoint receives the request, gets the current user and the service through dependency injection, and delegates the work. It contains no business logic and no SQL. |
| **Model**: entities | `backend/app/models/` | SQLAlchemy 2.0 ORM (Alembic migrations; PostgreSQL in Compose/CI, SQLite by default locally) | `User`, `RefreshToken`, `Watchlist`, `WatchlistItem`, `Portfolio`, `PortfolioHolding`, `PriceAlert`, `AlertDelivery` |
| **Model**: business logic | `backend/app/services/` | Plain Python classes; `WatchlistService`, `PortfolioService` and `AlertService` use **FastCRUD** | `WatchlistService` enforces ownership, normalises symbols, validates tickers and rejects duplicate symbols; `AuthService` handles registration and login |
| **Model**: external data | `backend/app/connectors/` | Adapter interface (`MarketDataConnector`) with yfinance and demo implementations | Used by `InstrumentService` to check that a ticker exists |
| **View** | `backend/app/schemas/` + Next.js frontend | Pydantic schemas define the JSON contract; Next.js/React render it | `WatchlistCreate`, `WatchlistItemCreate` (input) and `Watchlist`, `WatchlistItem` (output), rendered by the `/watchlist` UI. (Only `/portfolio` remains a placeholder.) |

**Which MVC type, and why:**

- **Action-based (request-based) Web MVC, also called "Model 2".** Every HTTP
  request is sent to exactly one controller action (a router function). The
  action calls the Model and returns data that is turned into the response.
  FastAPI, like Spring MVC or Django, works in this request → action → model →
  response cycle. It is not component-based (like JSF, or Streamlit's widget
  model).
- **The View is split between server and client.** The server does not render
  HTML. Its "view" is the Pydantic response model, which serialises the Model
  to JSON and validates incoming data. The real presentation is rendered on
  the client by Next.js. This is the usual MVC variant for a REST API with a
  separate frontend.
- **The Model has two layers: services and entities.** We do not let
  controllers use the ORM directly. A service layer between them keeps the
  rules (ownership checks, ticker validation, duplicate detection) in one
  testable place, and FastCRUD gives the services the standard CRUD
  operations. FastAPI does not generate CRUD itself, so we use this library.

### 2.3 Differences between the prototype and current design

| Aspect | Streamlit prototype (`ai_module`) | FastAPI design (`backend`) |
|--------|-----------------------------------|----------------------------|
| View / Controller | Mixed in `app.py` | Separate: routers (Controller) vs. schemas + Next.js (View) |
| Model | Functions in `stock_data.py`, no persistence | SQLAlchemy entities + services, persisted through the configured database |
| AI / LLM | Called directly from the UI script through `ai_engine.py` | Implemented behind a replaceable connector and called by backend services |
| Structure | Mostly functions | Classes, so pyreverse can produce a meaningful class diagram |
| Testability | Hard to test separately from the UI | Services and routers are tested with pytest and behave |

The prototype was removed on 2026-11-26. Its supported AI features now run
through the backend service and connector layers.

### 2.4 Frontend MVC (Next.js)

The Next.js 15 + React 19 + TypeScript frontend consumes the FastAPI backend over
REST using generated OpenAPI types and `openapi-fetch`, with `frontend/src/middleware.ts`
proxying `/api/*` at runtime to `BACKEND_INTERNAL_URL`. Shipped screens cover
search (`/search`), stock dashboard (`/stocks/[symbol]`), research brief with
risk and forecast panels (`/stocks/[symbol]/brief`), AI chat (`/ai-chat` and
`/stocks/[symbol]/chat`), watchlist CRUD (`/watchlist`), accounts (`/login`,
`/register`, header account menu `SCRUM-141`), and Vision (`/vision`, `SCRUM-130`). Portfolio UI (`/portfolio`,
`SCRUM-105`) and price alerts UI are scheduled for next semester (backend APIs are already implemented); Sprint 9 adds the landing page
(`/`) and persistent floating chat widget (`SCRUM-133`).

| MVC Concern | Frontend Role |
|---|---|
| **Model** | Generated API types and API client |
| **View** | React components and pages |
| **Controller** | Next.js page and event handlers that coordinate API requests |

Analysis and market-data results originate from backend services; the frontend
renders the API responses.

---

## 3. Architectural Goals and Constraints

### Technology Stack

The full technology stack is documented in [SRS Section 2.3](SoftwareRequirementsSpecification.md#23-technology-stack). The key framework and infrastructure choices that shape this architecture are summarised below.

| Layer | Technology | Role |
|---|---|---|
| **Backend framework** | Python 3.13 · FastAPI · Uvicorn · Pydantic | REST API, request routing, data validation |
| **ORM / migrations** | SQLAlchemy 2.0 (async) · Alembic | Persistence and schema versioning for all domains |
| **Frontend** | Next.js 15 · React 19 · TypeScript | SPA client consuming the REST API (`openapi-fetch` + runtime `/api/*` middleware proxy) |
| **AI prototype** | Python · Streamlit | Standalone AI analysis and chat interface (removed 2026-11-26, see section 5.2) |
| **Databases** | PostgreSQL 17/18 (Docker Compose, CI, Railway) · SQLite via `aiosqlite` (default `DATABASE_URL` for local runs without Docker) | Persistence for identity and financial data through the same SQLAlchemy models and Alembic migrations |
| **Containerisation & Hosting** | Docker · Docker Compose · Railway | Local multi-container dev (`postgres`, `backend`, `frontend`) and live cloud deployment |
| **CI** | GitHub Actions | `ruff`, `mypy`, `pytest` (with Postgres 17.5), OpenAPI diff, `behave` BDD, `pip-audit`, `gitleaks`, and frontend `lint`/`type-check`/`build` |

### Goals

- Achieve strict separation of concerns across four backend layers so each can evolve, be tested, or be replaced independently.
- Keep external providers (market data, LLM) fully interchangeable via the `Protocol`-based Connector pattern.
- Ensure stateless REST API design with JWT authentication so the backend can scale horizontally.
- Provide transparent, non-advisory financial analysis — all computed values carry explicit uncertainty metadata and disclaimers.
- Deliver a full-stack product: a Next.js frontend consumes the FastAPI backend over REST.
- Support incremental delivery: identity, watchlist, portfolio and alert features all persist through one SQLAlchemy layer (SCRUM-84, SCRUM-67, SCRUM-68). The interim raw-SQLite `Database` class has been deleted.

### Constraints

- Python 3.13 with FastAPI (backend); Next.js + React + TypeScript (frontend).
- SQLAlchemy is the persistence layer. The default local `DATABASE_URL` uses SQLite; Docker Compose and CI use PostgreSQL. Alembic manages versioned schema migrations (SRS SUP-8).
- No real-money trading, personalized investment recommendations, or financial advice output — enforced at both the LLM connector level and the application layer.
- Target environments: local development (no-Docker or Docker Compose with `postgres` + `backend` + `frontend`); live cloud deployment on Railway (with `docker-compose.yml` also supporting VPS + Nginx).
- Team size is small; frameworks and tooling are chosen to minimize operational overhead.

---

## 4. Use-Case View

This view illustrates the actors and use cases of the Stock Market Analyzer, showing which roles interact with which features. It is derived from and consistent with the [Use-Case Diagram in SRS Section 2.2](SoftwareRequirementsSpecification.md#22-use-case-diagram).

![Use-Case Diagram](Media/UseCaseDiagram.jpg)

### 4.1 Use-Case Realizations

| Domain | Use Cases | Status |
|---|---|---|
| **Instruments & Market Data** | Search tickers · View quote & 1W–1Y history · View news | Semester 1 — Live Demo (Guest) |
| **Research & Intelligence** | Generate structured research brief (+ PDF export) · Chat with AI bot | Semester 1 — Live Demo (Brief: Guest; Chat: Auth in UC / Guest+Auth in UI) |
| **Risk & Forecasting** | View composite risk score (`risk-v2`) · View volatility forecasts · Run long-term scenario analysis (`forecast-v2`) | Semester 1 — Live Demo (Guest) |
| **Authentication** | Register account · Log in · Log out · Delete account · Refresh Token | Semester 1 — Live Demo (Register/Log in: Guest; Log out/Delete: Auth) |
| **Watchlists** | Manage watchlists (Add · Remove · List) | Semester 1 — Live Demo (Auth) |
| **Sprint 9 Surfaces** | Landing page (`/`, `SCRUM-131`) · Vision page (`/vision`, `SCRUM-130`) · Global AI Chat widget (`SCRUM-132`) | Shipped Scope Additions |
| **Portfolios & Price Alerts** | Manage portfolios (UI) · Manage price alerts (UI) | Next Semester (not in demo — Backend CRUD/Worker shipped; UI Next Semester) |
| **Future UX & Analytics** | View candlestick graph · View event-driven news feed · Run backtest evaluation · AI learning & adaptive models · Mobile support · Graphical UI & motion effects | Next Semester (not in demo) |
| **Administration** | Manage LLM · Manage stock data API | Deferred (administration) |

---

## 5. Logical View

### 5.1 Overview

The backend is organized as a single-module FastAPI application with a clear directory-per-layer structure. Each layer interacts only with the layer directly below it; cross-layer jumps do not exist in production code.

#### FastAPI Framework Architecture

The diagram below, taken from the [official FastAPI documentation](https://fastapi.tiangolo.com/tutorial/bigger-applications/), shows the modular package structure FastAPI recommends for larger applications — the same layer-separation pattern our backend follows.

![FastAPI Bigger Applications — package structure](https://fastapi.tiangolo.com/img/tutorial/bigger-applications/package.drawio.svg)

*Source: [fastapi.tiangolo.com — Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/)*

#### Our Backend Directory Structure

```
backend/app/
├── controllers/    # HTTP layer — FastAPI routers
├── services/       # Business logic layer
├── connectors/     # Provider abstraction layer (Protocol interfaces + implementations)
├── models/         # SQLAlchemy ORM models (identity, watchlists, portfolios, alerts)
├── workers/        # Background jobs (alert evaluation)
├── schemas/        # Pydantic request/response contracts
├── core/           # Cross-cutting: config, security, DB sessions, error handling, rate limiting
├── dependencies.py # FastAPI dependency injection wiring
└── main.py         # App factory, middleware, router registration
```

### 5.2 Architecturally Significant Design Packages

#### Class diagram (generated from code, with MVC regions)

![Class diagram with MVC regions](Media/class-diagram-mvc.png)

*Figure 5.2: class diagram of the FastAPI backend for the Watchlist, Portfolio,
Alert and Authentication use cases. It was generated from the source code with
pyreverse (pylint 4.1.4) and rendered with PlantUML; nothing was drawn by
hand. Source: [`architecture/class-diagram-mvc.puml`](architecture/class-diagram-mvc.puml).
Regeneration steps: [`architecture/README.md`](architecture/README.md).*

**MVC regions (colours in the diagram):**

- **Controller (orange)**: `watchlists router`, `portfolio router`,
  `alerts router` and `auth router` in `app/controllers`. They map HTTP
  endpoints to handlers, for example
  `POST /watchlists/{watchlist_id}/items → add_watchlist_item()`, and delegate
  to the services.
- **View (blue)**: the Pydantic schemas in `app/schemas` (`WatchlistCreate`,
  `Watchlist`, `WatchlistItem`, `PortfolioCreate`, `Portfolio`, `Holding`,
  `AlertCreate`, `Alert`, `DeliveryRead`, `Credentials`, `AuthResponse`, ...).
  They form the validated JSON contract that the Next.js frontend renders.
- **Model (greens)**:
  - the SQLAlchemy entities in `app/models` (`User`, `RefreshToken`,
    `Watchlist`, `WatchlistItem`, `Portfolio`, `PortfolioHolding`,
    `PriceAlert` and `AlertDelivery`, all inheriting from `Base`);
  - the services in `app/services`: `WatchlistService`, `PortfolioService`
    and `AlertService` (built on FastCRUD), `AuthService` and
    `InstrumentService`;
  - the market-data adapters in `app/connectors` (`MarketDataConnector` with
    `YFinanceMarketDataConnector` and `DemoMarketDataConnector`).

**How to read it:** dashed arrows go from a router to the schemas and services
it uses. `WatchlistService`, `PortfolioService` and `AlertService` each
aggregate `InstrumentService`, which aggregates a `MarketDataConnector`; this
is how a ticker is checked before it is added to a watchlist, a portfolio or
an alert. The links between entities are shown as typed attributes (for
example `User.watchlists : Mapped[list['Watchlist']]`). The table relations
themselves are in the EER model in section 9.

#### Package dependency diagram (generated, MVC roles)

The module-level dependency diagram of the same code, also generated by
pyreverse and coloured by MVC role (orange = Controller, blue = View/Schema,
green = Model).

![Package diagram with MVC roles](Media/package-diagram-mvc.png)

*Figure 5.3: package diagram generated with pyreverse.*

#### Class diagrams per use case (generated)

Figure 5.2 is too large to read at a glance, so the same script also writes
one smaller diagram per use case. Each one is a filtered view of the same
generated classes: the use case's router, schemas, service and entities, plus
`User`/`Base` and, where tickers are validated, `InstrumentService` and the
market-data connectors.

![Class diagram: Manage Watchlist](Media/class-diagram-watchlist.png)

*Figure 5.4a: Manage Watchlist.*

![Class diagram: Manage Portfolios](Media/class-diagram-portfolio.png)

*Figure 5.4b: Manage Portfolios.*

![Class diagram: Price Alerts](Media/class-diagram-alerts.png)

*Figure 5.4c: Price Alerts.*

![Class diagram: Authentication](Media/class-diagram-auth.png)

*Figure 5.4d: Authentication.*

**What the generated diagrams do not show:** pyreverse draws no realization
arrow from `YFinanceMarketDataConnector` and `DemoMarketDataConnector` to
`MarketDataConnector`, because the connectors satisfy the `Protocol`
structurally instead of inheriting from it. It also shows SQLAlchemy
relationships only as typed attributes, not as composition. Those ownership
relations (for example `Portfolio` → `PortfolioHolding`, delete-orphan) are
visible in the EER model in section 9.

The earlier hand-drawn overview (`Media/UML-class-diagram.drawio`,
`Media/UML-class-diagram-full.png`) is no longer part of this document. It
showed the removed raw-SQLite `Database` class and had no portfolio or alert
entities. The files are kept only for history.

---

#### `core/` — Cross-cutting Infrastructure

Owns configuration, security primitives, persistence bootstrapping, error catalog, and rate limiting. Contains no domain logic.

| Component | Role |
|---|---|
| `config.py` | `Settings` (Pydantic `BaseSettings`); reads environment variables or `.env`. Single-instance via `@lru_cache`. |
| `security.py` | Argon2 password hashing, JWT creation/validation (`HS256`), refresh token generation (UUID hex). |
| `database.py` | SQLAlchemy async engine + `AsyncSession` factory; used by all persistent services and the alert worker via DI. (The former raw-`sqlite3` `Database` class in `db.py` was deleted in SCRUM-68.) |
| `errors.py` | `BackendError` (single typed exception class with `code`, `message`, `status_code`, `details`); FastAPI exception handlers. |
| `rate_limit.py` | `FixedWindowLimiter` — in-memory, per-process fixed-window limiters: global API (`120 req/60s` per IP via `API_RATE_LIMIT`), `auth_limiter` (`30 req/60s` per IP), and `research_limiter` (`10 req/60s` per user for brief/chat/explain). |

---

#### `models/` — SQLAlchemy ORM

SQLAlchemy `DeclarativeBase` models covering all 8 tables, managed by Alembic migrations `0001`–`0003`.

| Model | Key Fields | Relationships |
|---|---|---|
| `User` | `id UUID PK`, `email UNIQUE`, `password_hash`, `created_at` | 1→N `RefreshToken`, 1→N `Watchlist`, 1→N `Portfolio`, 1→N `PriceAlert` |
| `RefreshToken` | `token_id UUID PK`, `user_id FK`, `token_hash UNIQUE`, `expires_at`, `revoked` | N→1 `User` (CASCADE DELETE) |
| `Watchlist` | `id UUID PK`, `user_id FK`, `name`, `created_at` | N→1 `User` (CASCADE), 1→N `WatchlistItem` |
| `WatchlistItem` | `id UUID PK`, `watchlist_id FK`, `symbol`, `created_at`, UNIQUE(`watchlist_id`, `symbol`) | N→1 `Watchlist` (CASCADE) |
| `Portfolio` | `id UUID PK`, `user_id FK`, `name`, `created_at` | N→1 `User` (CASCADE), 1→N `PortfolioHolding` |
| `PortfolioHolding` | `id UUID PK`, `portfolio_id FK`, `symbol`, `quantity`, `created_at`, UNIQUE(`portfolio_id`, `symbol`) | N→1 `Portfolio` (CASCADE) |
| `PriceAlert` | `id UUID PK`, `user_id FK`, `symbol`, `operator` (`above`/`below`), `threshold`, `active`, `created_at` | N→1 `User` (CASCADE), 1→N `AlertDelivery` |
| `AlertDelivery` | `id UUID PK`, `alert_id FK`, `triggered_price`, `message`, `read`, `delivered_at`, UNIQUE(`alert_id`, `triggered_price`) | N→1 `PriceAlert` (CASCADE) |

---

#### `connectors/` — Provider Abstraction Layer

The Connector pattern is the most significant architectural element in the codebase. All external dependencies are accessed through Python `Protocol` interfaces, ensuring no service code is coupled to a specific provider.

**`MarketDataConnector` (Protocol)**

Defines six async methods: `search`, `validate`, `quote`, `candles`, `news`, `beta`. Two implementations are provided:

| Implementation | Description |
|---|---|
| `DemoMarketDataConnector` | Deterministic local connector. Returns hard-coded data for 6 tickers (`AAPL`, `MSFT`, `TSLA`, `AMZN`, `GOOGL`, `NVDA`). Active when `MARKET_DATA_PROVIDER=demo` (rejected in `ENVIRONMENT=production`). |
| `YFinanceMarketDataConnector` | Wraps the `yfinance` library. Provides live Yahoo Finance data. Active when `MARKET_DATA_PROVIDER=yfinance`. |

**Provider terms, caching, budget, and operational limits (SCRUM-119):**

- `YFinanceMarketDataConnector` uses Yahoo Finance's public, keyless endpoints
  (instrument search via `query2.finance.yahoo.com`, quotes/history/news via the
  `yfinance` library). No API key is required, so no request or recorded
  response can contain credentials.
- Quotes are **delayed** (Yahoo serves delayed data for many exchanges). Every
  response carries `DataMeta` with `source: "yfinance"` and `delayed: true`,
  so the API surfaces the delayed/real-time status to clients on every payload.
- The endpoints are unofficial and undocumented; Yahoo publishes no formal rate limits,
  so `InstrumentService` caches quotes, candles, and beta for `PROVIDER_CACHE_SECONDS` (`60s` default),
  serves cached entries marked `availability: "stale"` on provider errors within `PROVIDER_MAX_STALE_SECONDS` (`300s` default),
  and enforces a per-window `PROVIDER_REQUEST_BUDGET` (`60` requests per `60s` window, returning `429 provider_rate_limited`), alongside `core/rate_limit.py`.
- Missing or invalid provider data is **rejected or flagged, never silently
  defaulted**: an unknown instrument raises `ConnectorUnavailable` (mapped by
  `InstrumentService` to a `503 provider_unavailable` or stale-cache response), a quote without
  a price is flagged `availability: "partial"`, and news items lacking a title,
  URL or date are skipped. The single fallback — beta defaulting to `1.0` — is a
  disclosed modelling assumption, listed in the analysis `assumptions` output.
- The connector contract is pinned by recorded-response contract tests
  (`backend/tests/test_yfinance_connector.py`), which replay captured Yahoo
  payloads through the adapter without network access.

**`LLMConnector` (Protocol)**

Defines seven async methods: `brief`, `chat`, `sentiment_score`, `news_feed`, `explain_risk`, `explain_volatility`, `explain_scenarios`. Two implementations:

| Implementation | Description |
|---|---|
| `DisabledLLMConnector` | Safe local no-op; returns canned text. Active when `LLM_PROVIDER=disabled`. |
| `GroqLLMConnector` | Wraps the Groq SDK with up to `2` retries (`1s`, `2s` backoff), `30s` timeout, and `24,000`-char prompt truncation. Never generates buy/sell/hold advice — enforced via `core/guardrails.py`. Active when `LLM_PROVIDER=groq`. |

---

#### `services/` — Business Logic Layer

Each service class owns a single functional domain. Services accept injected dependencies (session, connectors, other services) and return Pydantic schemas. The only service-to-service dependency is on `InstrumentService`, which `WatchlistService`, `PortfolioService` and `AlertService` use to validate tickers and fetch prices. The shared FastCRUD helpers live in `services/crud.py`.

| Service | Dependencies | Responsibility |
|---|---|---|
| `AuthService` | `AsyncSession`, `Settings` | User registration/login, JWT + refresh token lifecycle, account deletion. |
| `WatchlistService` | `AsyncSession`, `InstrumentService` | Watchlist CRUD (FastCRUD); enforces per-user ownership; validates tickers before adding them. |
| `PortfolioService` | `AsyncSession`, `InstrumentService` | Portfolio and holding CRUD (FastCRUD) with live price enrichment. |
| `AlertService` | `AsyncSession`, `InstrumentService` | Price alert creation/deletion and notifications (FastCRUD); idempotent evaluation via UNIQUE constraint on `(alert_id, triggered_price)`. Run periodically by `workers/alerts.py`. |
| `InstrumentService` | `MarketDataConnector`, `Settings` | Search, quote, history/candles, and news with `60s` caching, `300s` stale fallback, and `60 req/60s` provider budget. |
| `NewsService` | `InstrumentService`, `LLMConnector` | Fetches symbol news and classifies headlines (`GOOD`/`BAD`/`NEUTRAL` + reason) via `LLMConnector.news_feed`. |
| `AnalysisService` | `InstrumentService`, `LLMConnector` | Composite risk score (`risk-v2`), maximum drawdown, avg dollar liquidity, and lognormal scenario forecast (`forecast-v2`). All results carry `AnalysisMeta` with disclaimer and assumptions. |
| `ResearchService` | `InstrumentService`, `LLMConnector` | Assembles `MarketSnapshot` and delegates brief, chat, and plain-English explainers to `LLMConnector` with figure-grounding and advice guardrails. |

---

#### `controllers/` — HTTP Layer

FastAPI `APIRouter` modules. Controllers are thin: they validate parameters via Pydantic, call one service method, and return the result.

| Router | Prefix | Endpoints |
|---|---|---|
| `health` | `/api/v1/health` | `GET /live`, `GET /ready` |
| `auth` | `/api/v1/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `DELETE /me` |
| `instruments` | `/api/v1/instruments` | `GET /search`, `GET /{symbol}/quote`, `GET /{symbol}/history`, `GET /{symbol}/news` |
| `watchlists` | `/api/v1/watchlists` | CRUD for watchlists and watchlist items |
| `portfolio` | `/api/v1/portfolios` | CRUD for portfolios and holdings |
| `alerts` | `/api/v1/alerts` | CRUD for price alerts, `GET /notifications`, `POST /notifications/{delivery_id}/read` |
| `analysis` | `/api/v1/instruments` | `GET /{symbol}/risk`, `GET /{symbol}/forecast` |
| `research` | `/api/v1/instruments` | `POST /{symbol}/brief`, `GET /{symbol}/brief/pdf`, `POST /{symbol}/chat`, `POST /{symbol}/explain/risk`, `POST /{symbol}/explain/volatility`, `POST /{symbol}/explain/scenarios` |

---

#### `schemas/` — Pydantic Contracts

Pydantic `BaseModel` schemas act as the data contract layer between all tiers. They enforce types at the boundary, eliminating defensive casting inside services.

Key schema groups:

- **`v1.py`** — Core shared types: `Quote`, `Candle`, `InstrumentMatch`, `NewsArticle`, `NewsItem`, `DataMeta`, `Availability`, `Page[T]`, `HistoryResponse`.
- **`auth.py`** — `Credentials`, `AuthResponse`, `RefreshRequest`.
- **`watchlists.py`** — `WatchlistCreate`, `Watchlist`, `WatchlistItemCreate`, `WatchlistItem`.
- **`portfolio.py`** — `PortfolioCreate`, `Portfolio`, `HoldingCreate`, `Holding`.
- **`alerts.py`** — `AlertCreate`, `Alert`, `DeliveryRead`.
- **`analysis.py`** — `RiskProfile`, `ForecastResponse`, `Scenario`, `AnalysisMeta`.
- **`ai.py`** — `AiBriefResponse`, `BriefSource`.
- **`research.py`** — `ChatRequest`, `ChatMessage`, `ChatResponse`, `ExplainResponse`.

---

#### `ai_module/` — Standalone AI Prototype (removed)

A self-contained Python module (`ai_engine.py`, `stock_data.py`, `app.py`) developed independently from the main backend. It provided early AI analysis capabilities and was removed on 2026-11-26 once the backend's AI services (`backend/app/services/research.py`, `backend/app/connectors/llm.py`) superseded all of its features.

---

## 6. Process View

*Not applicable for this project scope.*

---

## 7. Deployment View

The Stock Market Analyzer uses containerized services managed locally with **Docker Compose** and hosted publicly on **Railway**.

### 7.1 Current Deployment

1. **Live Cloud Deployment (Railway — `production` environment):**
   - **`frontend` service** (`https://frontend-production-65a4088f.up.railway.app`, Next.js 15 standalone on port `3000`) — handles browser traffic and proxies `/api/*` at runtime via `frontend/src/middleware.ts` to the backend.
   - **`backend` service** (`https://backend-production-c2361b07.up.railway.app`, FastAPI + Uvicorn on port `8000`) — runs `alembic upgrade head` on startup and enforces `validate_production()`.
   - **`Postgres` service** (`postgres-ssl:18` + `postgres-volume`) — persists all 8 ORM-managed tables (`users`, `refresh_tokens`, `watchlists`, `watchlist_items`, `portfolios`, `portfolio_holdings`, `price_alerts`, `alert_deliveries`).

2. **Local Docker Compose (`docker-compose.yml`):**
   - Runs all three containers (`postgres` 17.5, `backend` on `:8000`, and `frontend` on `:3000` with `BACKEND_INTERNAL_URL=http://backend:8000`).
   - Without Docker, the default `DATABASE_URL` in `core/config.py` points the same SQLAlchemy models at a local SQLite file (`sqlite+aiosqlite:///backend/data/app.db`).

### 7.2 Optional VPS Reverse-Proxy Deployment

```
Client Browser
      │  HTTPS
      ▼
  Nginx / Caddy (reverse proxy, port 443)
      │
      ├── / → Next.js Frontend container (port 3000)
      └── /api → Backend Container (port 8000)
                      │
                      └── PostgreSQL (port 5432)
```

PostgreSQL holds all 8 tables, migrated via Alembic. When self-hosting Docker Compose on a VPS, Nginx or Caddy handles TLS termination and path-based routing.

### 7.3 Components

| Component | Technology | Status |
|---|---|---|
| Backend | Python 3.13 · FastAPI · Uvicorn | Implemented & Live (Railway) |
| AI module | Python · Streamlit (standalone) | Removed 2026-11-26 (superseded by backend research services) |
| Frontend | Next.js 15 · React 19 · TypeScript | Implemented & Live (Railway) — search, dashboard, brief, AI chat, watchlist, auth, and vision screens shipped (`/portfolio` & alerts UI moved to Next Semester) |
| Database (dev) | PostgreSQL 17.5 via Docker Compose · SQLite locally | Implemented (all 8 tables) |
| Database (prod) | PostgreSQL 18 (`postgres-ssl:18` on Railway) | Live (Railway) |
| Reverse proxy / Edge | Railway edge TLS + Next.js runtime middleware proxy (`middleware.ts`); Nginx optional for VPS | Live (Railway) |
| Container runtime | Docker + Docker Compose | Implemented |
| CI environment | GitHub Actions + PostgreSQL 17.5 service | Implemented |

### 7.4 Startup Sequence (Docker Compose / Railway Container)

```
Container start
    │
    ▼
PostgreSQL starts   ← health check before API starts
    │
    ▼
Alembic upgrade head   ← applies pending migrations
    │
    ▼
uvicorn app.main:app   ← starts FastAPI on 0.0.0.0:${PORT:-8000}
```

### 7.5 Configuration (Environment-Driven)

| Variable | Default | Purpose |
|---|---|---|
| `ENVIRONMENT` | `development` | Enables `validate_production()` checks when set to `production` |
| `MARKET_DATA_PROVIDER` | `demo` | Selects connector implementation (`demo` or `yfinance`; `demo` rejected in production) |
| `LLM_PROVIDER` | `disabled` | Selects LLM connector (`disabled` or `groq`) |
| `DATABASE_URL` | `sqlite+aiosqlite:///backend/data/app.db` (`core/config.py`); required PostgreSQL URL in Docker Compose / Railway | SQLAlchemy async engine target |
| `DATABASE_PATH` | `backend/data/app.db` | **Removed.** It belonged to the deleted `Database` class; no backend code read it, and it was dropped from `docker-compose.yml` (2026-11-30). |
| `JWT_SECRET` | *(dev placeholder)* | HS256 signing key — must be overridden in production |
| `GROQ_API_KEY` | `None` | Required only when `LLM_PROVIDER=groq` |
| `GROQ_MODEL` | `qwen/qwen3.8-27b` | Groq model identifier |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated CORS allowlist |
| `API_RATE_LIMIT` | `120` | Global per-IP API requests allowed per 60s window |
| `PROVIDER_CACHE_SECONDS` | `60` | Freshness TTL for cached market quotes, candles, and beta |
| `PROVIDER_MAX_STALE_SECONDS` | `300` | Max age to serve stale cached market data on provider errors |
| `PROVIDER_REQUEST_BUDGET` | `60` | Max external market-provider calls per budget window |
| `PROVIDER_BUDGET_WINDOW_SECONDS` | `60` | Budget window duration in seconds |
| `BACKEND_INTERNAL_URL` | `http://localhost:8000` | Server-side target used by Next.js `middleware.ts` to proxy `/api/*` |
| `NEXT_PUBLIC_AI_DATA_SOURCE` | `fixtures` | Build-time frontend flag (`fixtures` or `api`) selecting live backend AI calls vs. local examples |

---

## 8. Implementation View

*Not applicable for this project scope.*

---

## 9. Data View

The backend uses a **single persistence layer**: the SQLAlchemy ORM, with the schema versioned by Alembic. PostgreSQL is used by Docker Compose and CI; the default local configuration uses SQLite. This meets SRS SUP-8 (versioned migrations) and REL-6 (UTC timestamps). All 8 tables are SQLAlchemy models created by migrations `0001_initial_schema` (identity, watchlists), `0002_portfolios`, and `0003_alerts`. The earlier raw-SQLite `Database` class was removed in SCRUM-84, SCRUM-67, and SCRUM-68.

All foreign keys use `ON DELETE CASCADE`. All timestamps are timezone-aware (`TIMESTAMPTZ`) and stored in UTC.

### 9.1 Entity Relationship Diagram

The ERD covers all 8 tables. Tables in the same colour group belong to the same functional domain.

| Domain | Tables | Engine | Migration |
|---|---|---|---|
| Identity | `users`, `refresh_tokens` | SQLAlchemy ORM | `0001` |
| Watchlists | `watchlists`, `watchlist_items` | SQLAlchemy ORM | `0001` |
| Portfolios | `portfolios`, `portfolio_holdings` | SQLAlchemy ORM | `0002` (SCRUM-67) |
| Alerts | `price_alerts`, `alert_deliveries` | SQLAlchemy ORM | `0003` (SCRUM-68) |

### 9.2 DB Model Overview

The EER diagram showing all current tables, columns, data types, keys, and foreign-key relationships:

![EER Model](Media/eer-model.svg)

**Key design decisions:**

- `users.id`, `watchlists.id`, `portfolios.id` are UUIDs, generated in application code — no database-side `AUTOINCREMENT`.
- `refresh_tokens.token_hash` stores a SHA-256 hash of the token; raw token values are never persisted.
- `watchlist_items` enforces `UNIQUE(watchlist_id, symbol)` — a symbol can appear only once per watchlist.
- `portfolio_holdings` enforces `UNIQUE(portfolio_id, symbol)` — position additions are updates, not inserts.
- `alert_deliveries` enforces `UNIQUE(alert_id, triggered_price)` — idempotency guard so the alert evaluation worker can be re-run without duplicate notifications.

---

## 10. Size and Performance

*Not applicable for this project scope.*

---

## 11. Quality

*Not applicable for this project scope.*
