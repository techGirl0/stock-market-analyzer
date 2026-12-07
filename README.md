# <img src="frontend/public/logo-emblem.png" alt="" width="60" align="middle"> Stock Market Analyzer

An educational market-intelligence platform for retail investors and fintech
learners. Users can search for a ticker and explore market data, related news,
transparent risk indicators, and forecast scenarios with clearly stated
uncertainty.

> This project is for education and research. It does not execute trades or
> provide personalized investment advice. Forecasts describe possible
> scenarios, not guaranteed outcomes.

## Live deployment

- **Web App:** https://wolf-street-signal.up.railway.app
- **Backend API Docs (Swagger):** https://wolf-street-signal-backend.up.railway.app/docs

## Product goals

WolfStreet Signal is being developed as a research copilot for retail
investors and fintech learners. The product goal is to take a user from a
ticker to a transparent, cited view of that company without pretending to
predict the future or make the decision for them.

The long-term vision includes five capabilities:

- **Live market data:** Streaming candles, watchlists, and technical indicators.
- **News intelligence:** Deduplicated, ticker-linked, sentiment-scored, and
  impact-ranked news.
- **Research assistant:** Structured, cited briefs with follow-up questions.
- **Forecasting:** Probabilistic short- and long-term scenarios with a visible
  track record.
- **Risk analysis:** Decomposable stock and portfolio risk profiles.

The first six months deliberately exclude real-money trading, personalized
buy/sell recommendations, options and crypto order books, and deep-learning
forecasters as a headline feature.

## Architecture

The implemented application has a **FastAPI and Python** backend and a
**Next.js, React, and TypeScript** frontend. SQLAlchemy models are managed by
Alembic; PostgreSQL is used with Docker Compose and CI, while local development
without Docker defaults to SQLite.

The longer-term product vision includes a larger data and analytics pipeline:

```text
Market/news providers -> ingestion -> Redis Streams
                              |
                              v
       news NLP | indicators | risk | forecasts | research agent
                              |
                              v
        PostgreSQL/TimescaleDB/pgvector + Redis cache
                              |
                              v
                    FastAPI REST/WebSocket
                              |
                              v
                         Next.js frontend
```

Technologies such as TimescaleDB, pgvector, Redis Streams, and the broader
analytics pipeline remain part of the vision, not the current implementation.
Provider and model adapters keep external services replaceable.

## Engineering principles

1. Numbers come from code; the language model explains them but never computes
   or invents them.
2. Every forecast includes a range, horizon, assumptions, and track record.
3. Use adapters at provider, model, and integration boundaries.
4. Store and exchange timestamps in UTC with versioned schemas and models.
5. Measure before introducing infrastructure such as Kafka or Kubernetes.
6. Review model claims independently before release.

User-facing language should describe insights, scenarios, risk, and historical
context. The application should avoid guarantees, target prices, and
instructional buy/sell language.

## Delivery scope

The implementation is intentionally phased so that the team can deliver a
complete user journey rather than disconnected features:

- **Semester 1 scope (live demo):** Search tickers, Generate structured research brief, View composite risk score, View volatility forecasts, Run long-term scenario analysis, Register account, Log in, Manage watchlists, Chat with AI bot, Log out, and Delete account.
- **Next semester (not in demo):** View candlestick graph, View event-driven news feed, Run backtest evaluation, Mobile support, Graphical UI & motion effects, Manage portfolios (UI), Manage price alerts (UI), and AI learning & adaptive models.
- **Deferred (administration):** Manage LLM and Manage stock data API.

The first end-to-end journeys are documented in [Search for a
Stock](documentation/UCs/SearchForAStock.md) and [Manage
Watchlist](documentation/UCs/ManageWatchList.md). Search covers ticker or
company-name lookup, a stock dashboard, quote/history/news loading states, and
clear no-results or unavailable-data handling. Watchlists cover adding,
viewing, and removing stocks with confirmation and strict per-user data
isolation.

## Documentation

- [Software Requirements Specification](documentation/SoftwareRequirementsSpecification.md)
- [Use Case Diagram](documentation/Media/UseCaseDiagram.jpg)
- [Search for a Stock use case](documentation/UCs/SearchForAStock.md)
- [Manage Watchlist use case](documentation/UCs/ManageWatchList.md)

## Project journal

The team shares the project decisions and progress on the
[WolfStreet Signal blog](https://wolfstreeetsignalblog.wordpress.com/):

- [Week 1: Introduction](https://wolfstreeetsignalblog.wordpress.com/category/introduction/)
  - Product purpose, research-first guardrails, and the scenario-based
    approach.
- [Week 2: Team, technology, and project setup](https://wolfstreeetsignalblog.wordpress.com/category/week-2/)
  - Technology choices, responsibilities, GitHub workflow, and project
    management.
- [Week 3: Requirements and overall use cases](https://wolfstreeetsignalblog.wordpress.com/category/week-3/)
  - Delivery scope, SRS, use-case areas, and explicit out-of-scope decisions.
- [Week 4: Search and watchlist use cases](https://wolfstreeetsignalblog.wordpress.com/2026/10/27/week-4-search-and-watchlist-use-cases/)
  - Detailed user journeys, alternative flows, activity diagrams, and
    mockups for the first two feature areas.
- [Week 5: Cucumber tests and AI usage](https://wolfstreeetsignalblog.wordpress.com/2026/11/02/testing-smarter-not-harder-how-ai-was-used-to-create-cucumber-test-scenarios/)
  - How AI was used to create test scenarios and what Cucumber tests are
    used for.
- [Week 6: SCRUM setup](https://wolfstreeetsignalblog.wordpress.com/2026/11/09/week-6-running-wolfstreet-signal-as-a-scrum-project-with-jira-rup-and-our-first-elaboration-sprint/)
  - SCRUM rules and Jira setup.
- [Week 7: Mid-project reflection](https://wolfstreeetsignalblog.wordpress.com/2026/11/17/week-7-a-small-reflections/)
  - Reflection on what has been built so far and what can be improved.
- [Week 8: Framework choice and CRUD generation](https://wolfstreeetsignalblog.wordpress.com/2026/11/22/framework-choice-and-crud-generation-from-architecture-to-features-in-wolfstreet-signal/)
  - From architecture to features: the framework decision and generated CRUD
    code.

## Current implementation

The backend implements authentication, instruments, watchlists, portfolios,
alerts, research, chat, risk, and forecast endpoints. The frontend delivers all
11 Semester 1 demo use cases (search, stock dashboard, research brief + PDF
export, risk score, volatility forecasts, scenario analysis, AI chat + floating
widget, watchlists, and account lifecycle) alongside `/vision` and `/` (while
`/portfolio`, alerts UI, and the remaining analytics/pipeline items remain on
the Next Semester roadmap).

## Repository layout

The backend is a layered FastAPI service in `backend/app/`: controllers expose
HTTP routes, services hold application logic, schemas define Pydantic contracts,
connectors isolate external providers, and core contains configuration,
security, persistence, and shared errors. The repository also contains
`documentation/` for requirements and design material, and `features/` for
acceptance scenarios.

Run the backend from the repository root with `py -m pytest backend/tests -q`,
or from `backend/` with `py -m pytest tests -q`. `docker compose up --build`
starts the backend and PostgreSQL; the frontend runs separately from
`frontend/`.

The Next.js frontend lives in `frontend/`. Run it with `npm install` and
`npm run dev` inside that folder (it proxies `/api` to the backend on port
8000). Price charts on the stock dashboard use
[Lightweight Charts](https://github.com/tradingview/lightweight-charts)
(Apache 2.0): it is small, made for financial time series, and works on
phone-sized screens.
