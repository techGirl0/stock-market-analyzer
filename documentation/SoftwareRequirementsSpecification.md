
# Stock Market Analyzer — Software Requirements Specification

## Table of Contents

- [1. Introduction](#1-introduction)
  - [1.1 Purpose](#11-purpose)
  - [1.2 Scope](#12-scope)
  - [1.3 Definitions, Acronyms and Abbreviations](#13-definitions-acronyms-and-abbreviations)
  - [1.4 References](#14-references)
  - [1.5 Overview](#15-overview)
- [2. Overall Description](#2-overall-description)
  - [2.1 Vision](#21-vision)
  - [2.2 Use Case Diagram](#22-use-case-diagram)
  - [2.3 Technology Stack](#23-technology-stack)
- [3. Specific Requirements](#3-specific-requirements)
  - [3.1 Functionality](#31-functionality)
  - [3.2 Usability](#32-usability)
  - [3.3 Reliability](#33-reliability)
  - [3.4 Performance](#34-performance)
  - [3.5 Supportability](#35-supportability)
  - [3.6 Design Constraints](#36-design-constraints)
  - [3.7 Online User Documentation and Help System Requirements](#37-online-user-documentation-and-help-system-requirements)
  - [3.8 Purchased Components](#38-purchased-components)
  - [3.9 Interfaces](#39-interfaces)
  - [3.10 Licensing Requirements](#310-licensing-requirements)
  - [3.11 Legal, Copyright and Other Notices](#311-legal-copyright-and-other-notices)
  - [3.12 Applicable Standards](#312-applicable-standards)
- [4. Supporting Information](#4-supporting-information)



## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) defines the functional and non-functional requirements of the stock market analysis application.

The document specifies the intended system functionality, constraints, and expected behavior. It establishes a common basis for system design, implementation, testing, and evaluation and supports verification that the implemented system meets the defined requirements.

The intended audience includes developers, project stakeholders, course instructors, and reviewers involved in the development and evaluation of the application.


### 1.2 Scope

The stock market analysis application (*WolfStreet Signal*) supports the exploration and analysis of financial market information. The original MVP scope (`SCRUM-13`) has evolved on `main` into a full-stack web application deployed on Railway (`https://wolf-street-signal.up.railway.app`).

#### Promised MVP (`SCRUM-13`) vs. Delivered on `main`

| Capability | Promised MVP (`SCRUM-13`) | Delivered on `main` |
|---|---|---|
| **User Accounts** | Register, log in, log out (`FUNC-1`–`FUNC-4`) | **Exceeded MVP:** Register, login, refresh rotation, logout, and **account deletion** (`FUNC-26`, `DELETE /api/v1/auth/me`) across FastAPI + Next.js (`/login`, `/register`, header account menu). |
| **Stock Search & Market Data** | Search by ticker/name + quote, chart, delayed/source indicator (`FUNC-5`–`FUNC-9`) | **Delivered (partial auto-refresh):** Search, quote, 1W–1Y area chart, news, source & delayed flags (`yfinance` + `demo`), stale/unavailable states (`/search`, `/stocks/[symbol]`). Configurable live auto-refresh without reload (`FUNC-6`) is out of scope for the course. |
| **News & Sentiment** | Stock news + sentiment labels (`FUNC-10`–`FUNC-14`) | **Delivered (headline labels):** `NewsService` labels headlines `GOOD`/`BAD`/`NEUTRAL` with reasons; numeric aggregate sentiment feeds risk/briefs. Per-article numeric confidence scores (`FUNC-12`) are out of scope for the course. |
| **Watchlists** | Personal watchlist CRUD + isolation (`FUNC-21`, `FUNC-25`) | **Delivered:** Full backend + SQLAlchemy persistence + Next.js `/watchlist` UI (empty state, add dialog, remove confirmation, per-user isolation). |
| **Price Alerts** | Create/remove alerts + in-app notifications (`FUNC-23`, `FUNC-24`) | **Backend only:** `/api/v1/alerts` CRUD, idempotent evaluation worker (`workers/alerts.py`), and `pytest` coverage shipped; frontend UI & scheduled worker execution deferred to Next Semester. |
| **Portfolios** | Create/view personal portfolio + live value (`FUNC-22`, `FUNC-25`) | **Next Semester (Backend API done; UI Next Semester):** `/api/v1/portfolios` CRUD, `yfinance` valuation, `pytest` & Behave BDD shipped; `/portfolio` frontend UI moved to Next Semester (`SCRUM-105`). |
| **Research Brief, Risk & Forecasts** | Structured brief (`FUNC-15`–`FUNC-19`); risk & forecasts originally deferred | **Exceeded MVP:** Structured brief (`POST /api/v1/instruments/{symbol}/brief`), **PDF export** (`/brief/pdf`), **composite risk score** (`risk-v2`), **volatility & 1y/3y/5y lognormal scenario forecasts** (`forecast-v2`), and plain-English AI explainers shipped on backend + `/stocks/[symbol]/brief`. |
| **AI Research Chat** | Optional Q&A without advice (`FUNC-20`) | **Delivered:** Grounded Q&A with advice-refusal guardrails and untrusted-data framing (`GroqLLMConnector` + `DisabledLLMConnector`) on backend + `/ai-chat` and `/stocks/[symbol]/chat`. |
| **Sprint 9 User-Facing Surfaces** | Not in original MVP (`SCRUM-130`–`133`) | **Delivered:** Vision page (`/vision`, `SCRUM-130`), dedicated Landing page (`/`, `SCRUM-131`) and always-available floating AI chat widget (`SCRUM-132`) all shipped in Sprint 9, plus a UI polish pass across screens (`SCRUM-133`). |
| **Frontend Web App & Cloud Hosting** | Planned Next.js UI + Docker | **Delivered:** Full Next.js 15 Linear-themed dark UI with typed `openapi-fetch` client, runtime `/api/*` proxy middleware, PostgreSQL 18, and live Railway deployment. |

The next-semester roadmap (`NEXT SEMESTER (not in demo)`) covers remaining UI/pipeline work (`Manage portfolios (UI)`, `Manage price alerts (UI)`, `View event-driven news feed`) and five newly planned enhancements: **AI learning & adaptive models** (`FUNC-29`), **Run backtest evaluation** (`FUNC-28`), **View candlestick graph** (`FUNC-27`), **Mobile support** (`USE-10`), and **Graphical UI & motion effects** (`USE-11`). Administration use cases (`Manage LLM`, `Manage stock data API`) remain deferred (`DEFERRED (administration)`).

The system focuses on presenting and analyzing financial information. It is not intended to execute financial transactions or provide personalized investment recommendations. Analytical results and forecasts may contain uncertainty and do not guarantee future market performance.



### 1.3 Definitions, Acronyms and Abbreviations

| Term | Definition |
|---|---|
| SRS | Software Requirements Specification; a document that specifies the functional and non-functional requirements of a software system. |
| API | Application Programming Interface; an interface that enables communication between software components or external services. |
| AI | Artificial Intelligence; techniques used to perform tasks that typically require human intelligence. |
| NLP | Natural Language Processing; techniques used to process and analyze human language. |
| Stock Ticker | A symbol used to identify a publicly traded stock or other financial instrument. |
| Market Data | Financial data relating to market activity, including stock prices, trading volumes, and historical price information. |
| Sentiment Analysis | The analysis of text to identify sentiment, such as positive, negative, or neutral sentiment in financial news. |
| Risk Analysis | The assessment and presentation of indicators that help describe financial risk and uncertainty. |
| Forecast | An estimate of possible future outcomes based on data, models, and stated assumptions. |
| Research Assistant | A system component that helps users investigate a stock by presenting structured information and supporting explanations. |
| Functional Requirement | A requirement specifying a function or behavior that the system must provide. |
| Non-functional Requirement | A requirement specifying a quality attribute or constraint, such as performance, reliability, or usability. |



### 1.4 References

The following resources provide project documentation, source code, and contact information.

| Icon | Resource | Description |
|---|---|---|
| 📁 | [Project Repository](https://github.com/techGirl0/stock-market-analyzer) | Source code and project documentation |
| 📝 | [Project Blog](https://wolfstreeetsignalblog.wordpress.com/) | Project updates and development progress |
| ✉️ | [Contact the Team](mailto:wolfstreetsignal@gmail.com) | Team contact email address |


### 1.5 Overview

Section 2 provides an overview of the stock market analysis application, including its vision, use case diagram, and technology stack. Section 3 specifies the functional and non-functional requirements of the system, covering aspects such as functionality, usability, reliability, performance, and design constraints. Finally, Section 4 contains supporting information related to the requirements and development of the system.


## 2. Overall Description

### 2.1 Vision
WolfStreet Signal serves as a knowledgeable resource for retail investors and fintech learners. The AI provides general suggestions and explanations based on available market data, financial news, risk indicators, and documented analysis. It must not make hunch-based or unsupported speculative claims, invent facts, perform undisclosed calculations, or offer personalized investment advice. Forecasts are presented as evidence-based probabilistic scenarios with stated assumptions and uncertainty so that users can make their own informed decisions.
### 2.2 Use Case Diagram

![Use Case Diagram](Media/UseCaseDiagram.jpg)

PlantUML source: [UseCaseDiagram.puml](Media/UseCaseDiagram.puml)

- **Solid ovals inside bold dashed box (`SEMESTER 1 SCOPE – SHOWN IN LIVE DEMO`):** Guest User (`Search tickers`, `Generate structured research brief`, `View composite risk score`, `View volatility forecasts`, `Run long-term scenario analysis`, `Register account`, `Log in`) and Authenticated User inheriting Guest User (`Manage watchlists`, `Chat with AI bot`, `Log out`, `Delete account`)
- **Dashed ovals (`NEXT SEMESTER (not in demo)`):** Guest User (`View candlestick graph`, `View event-driven news feed`, `Run backtest evaluation`, `Mobile support`, `Graphical UI & motion effects`) and Authenticated User (`Manage portfolios (UI)`, `Manage price alerts (UI)`, `AI learning & adaptive models`)
- **Dotted ovals (`DEFERRED (administration)`):** Admin (`Manage LLM`, `Manage stock data API`)

#### 2.2.1 Use-case scope and requirements mapping

The use-case diagram provides a high-level view of user goals. Section 3.1 and Section 3.2 decompose those goals into testable functional and usability requirements. The current implementation status and next-semester roadmap map as follows:

| Use case | Status | Included scope | Related requirements |
| --- | --- | --- | --- |
| Search tickers | Semester 1 — Live Demo (Guest) | Search by ticker or company name and view the selected instrument's available market data and historical price chart. | FUNC-5–FUNC-9 |
| Generate structured research brief | Semester 1 — Live Demo (Guest) | Generate a sourced brief (plus PDF export `/brief/pdf`) containing a market snapshot, news & sentiment, risk indicators, forecast scenarios, and limitations. | FUNC-15–FUNC-19 |
| View composite risk score | Semester 1 — Live Demo (Guest) | Calculate and display a 1–10 composite risk score (`risk-v2`) with component breakdown and plain-English explanations. | FUNC-17 |
| View volatility forecasts | Semester 1 — Live Demo (Guest) | Calculate and display statistical expected price-movement ranges (`forecast-v2`) with assumptions and non-prediction disclaimers. | FUNC-18, FUNC-19 |
| Run long-term scenario analysis | Semester 1 — Live Demo (Guest) | Present illustrative bear/base/bull lognormal scenarios across 1y, 3y, and 5y horizons with stated assumptions. | FUNC-18, FUNC-19 |
| Register account | Semester 1 — Live Demo (Guest) | Register with a valid email address and password, including validation and secure password storage. | FUNC-1, FUNC-3, FUNC-4 |
| Log in | Semester 1 — Live Demo (Guest) | Securely authenticate a registered user and issue access and refresh tokens. | FUNC-2, FUNC-3 |
| Manage watchlists | Semester 1 — Live Demo (Auth) | Add and remove watchlist instruments with confirmation and per-user data isolation. | FUNC-21, FUNC-25 |
| Chat with AI bot | Semester 1 — Live Demo (Auth) | Answer questions and provide general explanations via `/ai-chat` and `/stocks/[symbol]/chat` using retrieved data and compliance guardrails, without personalized investment advice. | FUNC-20 |
| Log out | Semester 1 — Live Demo (Auth) | Allow an authenticated user to end the session and revoke refresh tokens. | FUNC-2, FUNC-3 |
| Delete account | Semester 1 — Live Demo (Auth) | Allow an authenticated user to delete their account and cascade-remove personal watchlists, portfolios, and alerts. | FUNC-26 |
| Vision page (`SCRUM-130`) | Scope addition — Shipped | Dedicated `/vision` page presenting product mission, architecture diagrams, UI mockups, and roadmap. | FUNC-30 |
| Landing page (`SCRUM-131`) | Scope addition — Shipped | Entry landing page at `/` introducing the platform and guiding users to search, vision, and authentication. | FUNC-31 |
| Always-available AI chat widget (`SCRUM-132`) | Scope addition — Shipped | Persistent floating chat launcher on every page (bottom-left), reusing the chat endpoint, guardrails and SafeMarkdown rendering. | FUNC-32 |
| View candlestick graph | Next Semester (not in demo — Guest) | Interactive OHLC candlestick chart (candle graph) with volume overlay on stock detail views. | FUNC-27 |
| View event-driven news feed | Next Semester (not in demo — Guest) | Dedicated event-driven and impact-ranked news feed across watchlisted instruments. | FUNC-10–FUNC-14 |
| Run backtest evaluation | Next Semester (not in demo — Guest) | Historical backtest implementation measuring empirical coverage and forecast error metrics (MAE, MAPE) with a visible track record. | FUNC-28 |
| Mobile support | Next Semester (not in demo — Guest) | Enhanced mobile-first layouts, touch-friendly charts, and responsive navigation/dialogs across all screens. | USE-5, USE-10 |
| Graphical UI & motion effects | Next Semester (not in demo — Guest) | Polished graphical UI with smooth transitions, chart/state animations, and accessible reduced-motion support. | USE-11 |
| Manage portfolios (UI) | Next Semester (not in demo — Auth) | Backend CRUD (`/api/v1/portfolios`), live `yfinance` valuation, `pytest`, and Behave BDD are shipped; `/portfolio` frontend UI is planned for Next Semester (`SCRUM-105`). | FUNC-22, FUNC-25, REL-1 |
| Manage price alerts (UI) | Next Semester (not in demo — Auth) | Backend `/api/v1/alerts` CRUD & idempotent evaluation worker (`workers/alerts.py`) are implemented; frontend UI & scheduled notifications are planned for Next Semester. | FUNC-23–FUNC-25 |
| AI learning & adaptive models | Next Semester (not in demo — Auth) | Trainable/adaptive ML forecasting and NLP sentiment models with versioned evaluation and retraining pipeline. | FUNC-29 |
| Manage LLM / Manage stock data API | Deferred (administration — Admin) | Administration tooling remains deferred outside the active student delivery periods. | — |

“Manage Portfolios” does not include buying or selling securities, broker integration, transaction execution, historical performance accounting, or advanced portfolio optimisation. Those capabilities remain outside the scope.

### 2.3 Technology Stack

The project uses the following technology stack (aligned with [SAD Section 3](SoftwareArchitectureDocument.md#technology-stack)):

- **Backend:** Python 3.13 with FastAPI, Uvicorn, Pydantic v2, FastCRUD, and `fpdf2` (PDF export)
- **Database & Migrations:** PostgreSQL 17/18 (`asyncpg`) for Docker Compose, CI, and Railway production; SQLite (`aiosqlite`) as the local development/test default, managed through SQLAlchemy 2.0 (async) and Alembic
- **Frontend:** Next.js 15 (App Router, standalone output, runtime middleware proxy), React 19, TypeScript, Lightweight Charts, `openapi-fetch`, `react-markdown` + `remark-gfm`
- **Market Data & AI:** `yfinance` (plus deterministic `DemoMarketDataConnector`), Groq LLM API (`GroqLLMConnector` + `DisabledLLMConnector`), deterministic quantitative analytics in `app/services/finance.py`
- **IDE & Version Control:** Visual Studio Code, IntelliJ IDEA, Jira, and GitHub
- **Deployment:** Docker, Docker Compose, and Railway (cloud hosting for Postgres + backend + frontend)
- **Testing, Security & CI Quality Tools:** `pytest`, `behave` (BDD), `ruff`, `mypy`, `pip-audit`, ESLint, TypeScript (`tsc --noEmit`), `next build`, OpenAPI freshness check, `gitleaks`, and GitHub Actions *(earlier-listed Jest, Espresso, JUnit, Codacy, CodeMR, and RestAssured were not adopted)*

## 3. Specific Requirements

### 3.1 Functionality

The system shall provide the following functional capabilities.

#### 3.1.1 User accounts

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| FUNC-1 | The system shall allow a user to register an account using a valid email address and password. | **Shipped** — `POST /api/v1/auth/register`, `/register`, `test_auth.py`, `register_account.feature` |
| FUNC-2 | The system shall allow a registered user to log in and log out securely. | **Shipped** — `POST /api/v1/auth/login`, `/refresh`, `/logout`, `/login`, header account menu (`SCRUM-141`), `login.feature`, `logout.feature` |
| FUNC-3 | The system shall validate required account fields and display an actionable message when input is invalid. | **Shipped** — `Credentials` schema, `AuthService` 8+ char check, UI form validation |
| FUNC-4 | The system shall store passwords using a secure one-way password-hashing method and shall never store them in plain text. | **Shipped** — Argon2id (`argon2-cffi`) via `core/security.py`, verified in `register_account.feature` |
| FUNC-26 | The system shall allow an authenticated user to delete their account, which shall remove the user's personal data, watchlists, portfolios, and alerts. | **Shipped (beyond MVP)** — `DELETE /api/v1/auth/me` with `ON DELETE CASCADE`, header account menu confirmation (`SCRUM-141`), `delete_account.feature` |

#### 3.1.2 Stock search and market data

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| FUNC-5 | The system shall allow users to search for a stock by ticker symbol or company name. | **Shipped** — `GET /api/v1/instruments/search`, `/search` UI, `search_stock.feature` |
| FUNC-6 | The system shall display the selected instrument's current or most recently available price, price change, percentage change, volume, and timestamp. While the page is open, the displayed values shall refresh at a configurable interval, within provider limits, without a full page reload. | **Partial** — Price, change, % change, volume, and `as_of` UTC timestamp are displayed on `/stocks/[symbol]`. Configurable live background auto-refresh while idle is **Out of scope (course)** (users refresh on demand/navigation). |
| FUNC-7 | The system shall display historical price data for a selected time range and interval when data is available. | **Shipped** — `GET /api/v1/instruments/{symbol}/history`, `PriceChart.tsx` (`1W` `1h`, `1M`–`1Y` `1d` ranges) |
| FUNC-8 | The system shall display the source and whether market data is real-time or delayed. | **Shipped** — `DataMeta` (`source`, `delayed`, `fetched_at`) rendered by `DataSourceNote.tsx` |
| FUNC-9 | The system shall show a clear unavailable-data message when a provider cannot return market data. | **Shipped** — `503 provider_unavailable` / `MessageBox` unavailable state, tested in `search_stock.feature` |
| FUNC-27 | *(Next Semester)* The system shall provide an interactive OHLC candlestick chart (candle graph) with optional volume overlay for selected instruments and time intervals. | **Next Semester** — Planned extension to `PriceChart.tsx` (`AreaSeries` shipped currently) |

#### 3.1.3 News and sentiment

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| FUNC-10 | The system shall display financial news related to a selected stock or company. | **Shipped** — `GET /api/v1/instruments/{symbol}/news`, `StockDashboard.tsx` |
| FUNC-11 | Each news item shall display its headline, publisher, publication time, source link, and a short summary when available. The system shall not reproduce the full text of articles. | **Shipped** — `NewsItem` / `NewsArticle` schemas & UI links to original source URL |
| FUNC-12 | The system shall analyze the sentiment of each displayed news item from its headline and available summary text, and label it as positive, negative, or neutral with a score or confidence value. | **Partial** — `NewsService` labels each item `GOOD`/`BAD`/`NEUTRAL` with a one-sentence reason via LLM (`news_feed()`), and `sentiment_score()` computes an aggregate `-1.0..+1.0` score for risk/briefs; per-article numeric confidence values are **Out of scope (course)**. |
| FUNC-13 | The system shall associate news items with the relevant ticker symbols using provider-supplied tags and the queried instrument, and shall not display an association it cannot determine. | **Shipped** — `YFinanceMarketDataConnector.news` queries per validated symbol and skips incomplete entries |
| FUNC-14 | The system shall identify unavailable, low-confidence, or incomplete analysis rather than presenting it as a confirmed result. | **Shipped** — `sentiment="unavailable"` when LLM disabled/unavailable, brief `limitations[]`, and `DataMeta.availability` |

#### 3.1.4 Research, risk, and forecasting

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| FUNC-15 | The system shall generate a structured research brief for a selected stock containing a market snapshot, recent news with a sentiment summary, risk indicators, forecast scenarios, and limitations. All figures in the brief shall come from the system's documented calculations and data sources. | **Shipped** — `POST /api/v1/instruments/{symbol}/brief`, `GET .../brief/pdf`, `/stocks/[symbol]/brief`, `_brief_figure_mismatches()` check |
| FUNC-16 | Research briefs shall show the sources and timestamps used to produce the brief. | **Shipped** — `BriefSource[]`, `as_of`, `generated_at` rendered in `BriefView.tsx` |
| FUNC-17 | The system shall calculate and display risk indicators for a selected stock, at minimum realized volatility, maximum drawdown, beta against a documented benchmark, and a liquidity indicator, using documented input data and methodology. | **Shipped (beyond MVP)** — `GET /api/v1/instruments/{symbol}/risk` (`risk-v2` in `finance.py` & `analysis.py`), `RiskPanel.tsx`, `view_risk_score.feature` |
| FUNC-18 | The system shall present forecast scenarios for documented time horizons (at least one week, one month, and three months), each with a range of outcomes, stated assumptions, an uncertainty range, and a model or data timestamp. | **Shipped (beyond MVP)** — `GET /api/v1/instruments/{symbol}/forecast` (`forecast-v2`: horizons `5d`, `10d`, `20d`, `1w`, `1m`, `3m`, `1y`, `3y`, `5y`), `ForecastPanel.tsx`, `run_scenario_analysis.feature`, `view_volatility_forecast.feature` |
| FUNC-19 | The system shall not present forecasts as guarantees, personalized advice, or a single mandatory price target. | **Shipped** — Pessimistic/Base/Optimistic range + `DISCLAIMER` + `FORECAST_ASSUMPTIONS` |
| FUNC-20 | When the research assistant is implemented, it shall answer questions and provide general suggestions using available application data and documented analysis, clearly identify the evidence and assumptions behind its responses, and state when the requested information is unavailable or insufficient to support a conclusion. It shall not tell a user to buy, sell, or hold a specific instrument or give personalized investment advice. | **Shipped** — `POST /api/v1/instruments/{symbol}/chat`, `core/guardrails.py` (`is_advice_request`, `ADVICE_REFUSAL`, `filter_llm_output`), `/stocks/[symbol]/chat`, `chat_with_aibot.feature` |
| FUNC-28 | *(Next Semester)* The system shall include a historical backtest implementation that evaluates forecast models across rolling historical windows, reporting empirical interval coverage and error metrics (such as MAE and MAPE) as a visible model track record. | **Next Semester** — Not yet implemented |
| FUNC-29 | *(Next Semester)* The system shall support AI learning pipelines (trainable/adaptive ML forecasting and NLP sentiment models) with versioned evaluation metrics, explicit uncertainty bounds, and no personalized buy/sell advice. | **Next Semester** — Not yet implemented |

#### 3.1.5 Watchlists, portfolios, and alerts

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| FUNC-21 | The system shall allow an authenticated user to add and remove stocks from a personal watchlist. | **Shipped** — `/api/v1/watchlists`, `/watchlist` UI (dashboard add-link + add dialog), `manage_watchlist.feature` |
| FUNC-22 | The system shall allow an authenticated user to create and view a personal portfolio containing selected instruments and quantities, with its current value calculated from the latest available prices. | **Partial (Backend shipped; UI Next Semester)** — `/api/v1/portfolios` CRUD + valuation (`test_portfolios.py`, `manage_portfolio.feature`); `/portfolio` frontend UI moved to Next Semester (`SCRUM-105`). |
| FUNC-23 | The system shall allow an authenticated user to create and remove price alerts for selected instruments. | **Partial (Backend shipped; UI Next Semester)** — `/api/v1/alerts` (`test_alerts.py`); frontend UI planned for next semester. |
| FUNC-24 | The system shall notify the user in the application when a configured price-alert condition is met, subject to provider availability. The notification shall state the condition that was met and shall not suggest buying or selling. | **Partial (Backend shipped; UI Next Semester)** — `workers/alerts.py` + `GET /api/v1/alerts/notifications` + idempotent `AlertDelivery`; in-app notification UI & scheduler planned for next semester. |
| FUNC-25 | Watchlists, portfolios, and alerts shall be isolated between user accounts. | **Shipped** — Service-layer `user_id` ownership checks returning `404` on cross-user access (`test_watchlists.py`, `test_portfolios.py`, `test_alerts.py`) |

#### 3.1.6 Sprint 9 user-facing surfaces (Scope Additions — `SCRUM-130`–`SCRUM-133`)

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| FUNC-30 | The system shall provide a public Vision page explaining the platform's mission, architecture, mockups, and semester roadmap (`SCRUM-130`). | **Shipped** — `/vision` (`frontend/src/app/vision/page.tsx`) |
| FUNC-31 | The system shall provide a dedicated landing page at `/` introducing WolfStreet Signal and guiding users to search, vision, and authentication (`SCRUM-131`). | **Shipped** — landing page at `/` (`frontend/src/app/page.tsx`) |
| FUNC-32 | The system shall provide an always-available AI chat widget accessible across application views (`SCRUM-132`). | **Shipped** — floating widget on every page (bottom-left); the dedicated `/ai-chat` and `/stocks/[symbol]/chat` pages also remain |

### 3.2 Usability

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| USE-1 | A first-time user shall be able to search for a stock and open its analysis from the main page without prior training. | **Shipped** — `/` redirects to `/search`, direct link to `/stocks/[symbol]` and `/brief` |
| USE-2 | The interface shall use consistent navigation, labels, controls, date formats, number formats, and chart conventions. | **Shipped** — Shared `Header.tsx`, `globals.css` Linear tokens, `lib/format.ts` |
| USE-3 | The system shall provide clear validation, loading, empty-state, and error messages for user actions. | **Shipped** — `LoadingState.tsx`, `MessageBox.tsx`, `EmptyState.tsx`, `Spinner.tsx` |
| USE-4 | Charts and analysis views shall include legends, units, and time ranges, and each chart shall provide a one-sentence text summary of what it shows. | **Shipped** — `PriceChart.tsx` (`summarize()`, range buttons, currency unit) |
| USE-5 | The interface shall be responsive and usable on supported desktop and mobile viewport sizes, down to a width of 360 px. | **Shipped (baseline)** — Responsive CSS media queries; expanded mobile polish tracked in `USE-10` |
| USE-6 | The web interface shall target WCAG 2.1 Level AA, including keyboard navigation, visible focus states, sufficient colour contrast, and labels for form controls. Automated accessibility checks shall run as part of the build. A formal conformance audit is not required for the first release. | **Partial** — Semantic landmarks, `aria-*` attributes, visible focus rings, and labelled controls implemented; automated accessibility CI runner (e.g., axe/pa11y) is **Out of scope (course)** (CI runs ESLint, `tsc`, and `next build`). |
| USE-7 | The system shall use neutral language such as "insight", "scenario", and "risk" and shall avoid wording that instructs a user to buy or sell. | **Shipped** — Neutral labels (`Pessimistic`/`Base`/`Optimistic`) and `core/guardrails.py` |
| USE-8 | Risk, sentiment, and forecast results shall provide concise contextual explanations through labels, tooltips, or linked help content. | **Shipped** — `<Term>` tooltips, `INDICATOR_HELP`, and `/explain/*` plain-English panels |
| USE-9 | Users shall be able to identify the age, source, and limitations of data shown on an analysis page. | **Shipped** — `DataSourceNote.tsx`, `PanelFooter.tsx`, and brief `limitations[]` |
| USE-10 | *(Next Semester)* All application views—including candlestick charts, watchlists, portfolios, alerts, and AI chat—shall provide full mobile support with touch-friendly controls and responsive mobile navigation. | **Next Semester** — Not yet implemented |
| USE-11 | *(Next Semester)* The graphical user interface shall incorporate purposeful motion, smooth state transitions, and interactive visual feedback while respecting the user's `prefers-reduced-motion` accessibility setting. | **Next Semester** — Baseline `prefers-reduced-motion` pulse exists in `brief.module.css`; rich UI motion planned for Next Semester |

### 3.3 Reliability

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| REL-1 | The system shall preserve user account data, watchlists, portfolios, and alerts across normal application restarts. | **Shipped** — SQLAlchemy 2.0 + Alembic migrations on PostgreSQL (`postgres-volume` in Docker/Railway) and SQLite locally |
| REL-2 | The system shall handle temporary provider, database, and network failures without exposing stack traces or corrupted results to users. | **Shipped** — Global exception handlers in `core/errors.py` returning typed `ErrorResponse` JSON with `request_id` |
| REL-3 | The system shall distinguish between unavailable, stale, partial, and successfully retrieved data. | **Shipped** — `Availability` enum (`available`, `partial`, `stale`, `unavailable`); `InstrumentService` serves cached data marked `stale` within `PROVIDER_MAX_STALE_SECONDS` (`300s` default) on provider failure, else `503 provider_unavailable` |
| REL-4 | Failed background ingestion or analysis jobs shall be logged with enough information to identify the failed operation and shall be retried automatically where safe, using a limited number of retries with increasing delays. | **Partial** — `GroqLLMConnector._complete()` retries up to `2` times with exponential backoff (`1s`, `2s`) and logs `request_id` + exception type; automated background job retry queues for ingestion/alerts are **Out of scope (course)** (`workers/alerts.py` runs synchronously on invocation). |
| REL-5 | The system shall prevent duplicate processing from creating duplicate user alerts, news items, or stored market records. | **Shipped** — `UNIQUE(watchlist_id, symbol)`, `UNIQUE(portfolio_id, symbol)`, `UNIQUE(alert_id, triggered_price)` |
| REL-6 | The system shall use UTC timestamps consistently for stored data, API responses, logs, and displayed update times. | **Shipped** — `datetime.now(timezone.utc)` and `DateTime(timezone=True)` (`TIMESTAMPTZ` in Postgres) |
| REL-7 | The system shall validate external data before storing or displaying it and shall not silently replace invalid values with fabricated defaults. | **Shipped** — Pydantic validation, `validate_production()`, missing quotes flagged `partial` or `503`; single disclosed modelling assumption `beta = 1.0` fallback in `YFinanceMarketDataConnector` / `DemoMarketDataConnector` documented in `assumptions[]` |
| REL-8 | The system shall provide health or readiness information for required backend dependencies. | **Shipped** — `GET /api/v1/health/live` and `GET /api/v1/health/ready` (`controllers/health.py`); note `/ready` currently reports application status only (Railway probes `/live` and Postgres uses a separate `pg_isready` health check) |
| REL-9 | A short database backup and restoration procedure shall be documented before production deployment, and the restoration shall be rehearsed at least once. | **Out of scope (course)** — Managed Railway Postgres volume is provisioned, but no formal backup/restore drill document or rehearsal was completed for the course release |

### 3.4 Performance

The following targets apply under the expected course-project load and reflect the implemented throttling and caching parameters (`core/config.py`, `core/rate_limit.py`, `services/instruments.py`).

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| PERF-1 | The system shall return a successful stock search response within 2 seconds for at least 95% of requests when the required data is cached or available locally. | **Targeted (unbenchmarked)** — Note: `InstrumentService.search()` does not use the `60s` quote/candle cache and calls the provider search endpoint directly |
| PERF-2 | The system shall return a historical chart data response within 3 seconds for at least 95% of requests under normal expected load. | **Targeted (unbenchmarked)** — Cached for `PROVIDER_CACHE_SECONDS` (`60s` default) per `(symbol, start, end, interval)` key |
| PERF-3 | The initial analysis page shall provide visible loading feedback within 1 second and shall identify any component that is still loading. | **Shipped** — Immediate `LoadingState` / `Generating` skeleton states in `SearchView`, `PriceChart`, `BriefView`, `RiskPanel`, `ForecastPanel` |
| PERF-4 | The system shall deliver live market updates through the supported WebSocket connection, when implemented, without requiring a full page reload. | **Out of scope (course)** — Uses REST + JSON on demand; WebSocket streaming not implemented |
| PERF-5 | The system shall paginate or limit news, search, and historical-data responses so that a single request does not return an unbounded result set. | **Shipped** — Enforced query bounds: `/search` `limit` `1..50` (default `10`), `/history` `limit` `1..500` (default `100`), `/news` `limit` `1..50` (default `10`) |
| PERF-6 | Background ingestion, sentiment analysis, and forecast calculations shall not block interactive API requests. | **Partial** — `GroqLLMConnector` runs blocking SDK calls in an async thread executor (`run_in_executor`); `yfinance` synchronous calls run inside async route handlers (`Out of scope (course)`: separate background worker/Redis queue) |
| PERF-7 | The API shall enforce configured rate limits for users and clients, and the system shall cache and throttle its calls to external providers to stay within their rate limits. | **Shipped (in-memory)** — Per-process `FixedWindowLimiter` (`120 req/60s` global/IP via `API_RATE_LIMIT`, `30 req/60s` auth/IP via `auth_limiter`, `10 req/60s` research/user via `research_limiter`) + `InstrumentService` `60s` cache, `300s` stale window, and `60 req/60s` provider request budget (`429 provider_rate_limited`). *(Distributed Redis rate limiting is Out of scope for the course.)* |
| PERF-8 | A performance test shall record response latency, error rate, and throughput, and where practical resource usage, for a representative workload, and its results shall be documented. | **Out of scope (course)** — No formal load-test benchmark report produced |

### 3.5 Supportability

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| SUP-1 | The codebase shall be organized into separate frontend, backend, service, data-access, and provider-adapter responsibilities. | **Shipped** — `frontend/` + `backend/app/{controllers,services,models,connectors,schemas,core,workers}` |
| SUP-2 | The project shall use version control and shall keep source code, configuration templates, and documentation under Git. | **Shipped** — GitHub repository with `.env.example` templates and `documentation/` |
| SUP-3 | The system shall expose configuration through environment variables or documented configuration files rather than hard-coded secrets or provider credentials. | **Shipped** — `backend/app/core/config.py`, `backend/.env.example`, `frontend/.env.local.example`, `validate_production()` |
| SUP-4 | The project shall provide setup, local-development, test, and Docker run instructions in the README. | **Shipped** — [README.md](../README.md) & [backend/README.md](../backend/README.md) |
| SUP-5 | The project shall include automated unit tests for calculations, validation, provider adapters, and other critical business logic. | **Shipped** — `backend/tests/` (`78+` tests via `pytest`) & `features/` (`12` Behave features / `36` scenarios) |
| SUP-6 | The project shall include integration or contract tests for the core API endpoints and for each external-service boundary, using recorded provider responses where practical. | **Shipped** — `test_yfinance_connector.py` (recorded Yahoo payloads), API integration tests, and Postgres CI job |
| SUP-7 | The system shall produce structured logs for authentication events, provider failures, background jobs, and unexpected application errors without logging secrets or sensitive credentials. | **Partial** — LLM/connector failures log `request_id` + exception class without secrets (`test_llm_key_hygiene.py`); full structured JSON audit logging across all auth events is **Out of scope (course)** |
| SUP-8 | Database changes shall be made through versioned migrations, and the API shall be versioned. Both shall be reviewed together with the related code changes. | **Shipped** — Alembic `0001`–`0003`, `/api/v1` prefix, CI OpenAPI schema freshness check |
| SUP-9 | Dependencies shall be pinned or bounded to supported versions and monitored with an automated dependency-vulnerability check, and known high-severity issues shall be resolved before a release. | **Shipped** — Pinned `backend/requirements.txt` + `package-lock.json`; CI runs `pip-audit` (and `gitleaks`) |
| SUP-10 | A maintainer shall be able to replace a market-data, news, or language-model provider through its adapter interface without rewriting unrelated application services. | **Shipped** — `MarketDataConnector` & `LLMConnector` `Protocol`s in `backend/app/connectors/` |

### 3.6 Design Constraints

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| CON-1 | The backend shall use Python with FastAPI and the frontend shall use Next.js, React, and TypeScript as specified in section 2.3. | **Shipped** |
| CON-2 | The system shall use REST and JSON for normal frontend-backend communication and may use WebSocket for live updates. | **Shipped** (REST/JSON; WebSocket not implemented) |
| CON-3 | The system shall use UTC and ISO 8601 timestamps for persisted and exchanged date-time values. | **Shipped** |
| CON-4 | The system shall access market-data, news, NLP, and LLM services through replaceable adapter or service interfaces. | **Shipped** |
| CON-5 | The system shall not execute trades, connect to a broker for order placement, or provide personalized buy/sell recommendations. | **Shipped** |
| CON-6 | The system shall communicate forecast uncertainty and shall not represent probabilistic scenarios as guaranteed future results. | **Shipped** |
| CON-7 | The system shall respect the licensing, attribution, rate-limit, redistribution, and delayed-data requirements of every external data provider. | **Shipped** (`DataMeta.source`, `delayed: true`, summary-only news links) |
| CON-8 | API keys, passwords, and other secrets shall not be committed to source control and shall be supplied through protected environment configuration. | **Shipped** (`.gitignore`, Railway env vars, CI `gitleaks`) |
| CON-9 | The application shall be deployable using Docker as specified in the technology stack. | **Shipped** (`backend/Dockerfile`, `frontend/Dockerfile`, `docker-compose.yml`, Railway) |
| CON-10 | The initial implementation shall support standard web browsers and shall not require specialized client hardware. | **Shipped** |
| CON-11 | The system shall follow the project's target standards for accessibility, web security, API documentation, and data protection described in section 3.12. | **Shipped** (see `USE-6`, `CON-12`–`CON-14`, `DOC-5`) |
| CON-12 | The system shall validate all external input on the server and shall access the database only through parameterized queries or an object-relational mapper, following the OWASP Top 10 guidance referenced in section 3.12. | **Shipped** (Pydantic v2 + SQLAlchemy 2.0 ORM) |
| CON-13 | Authentication shall use short-lived access tokens with a refresh mechanism, failed login attempts shall be rate limited, cookies carrying tokens shall be HttpOnly, Secure, and SameSite, and cross-origin access shall be restricted to an explicit allowlist. | **Partial (Implementation choice)** — JWT access tokens + rotating SHA-256 refresh tokens (`auth_limiter` `30 req/60s` per IP) and explicit `CORS_ORIGINS` allowlist are shipped. The Next.js client stores/sends `Authorization: Bearer` tokens via `tokenStore` (proxied same-origin via `middleware.ts`) rather than HttpOnly cookies (**HttpOnly cookie transport: Out of scope (course)**). |
| CON-14 | Text received from external sources, such as news content, shall be treated as untrusted: it shall be encoded when displayed and shall never be executed or followed as instructions by any automated component. | **Shipped** (`SafeMarkdown` with `skipHtml`, `BEGIN/END UNTRUSTED EXTERNAL DATA` delimiters in `research.py`) |

### 3.7 Online User Documentation and Help System Requirements

The system shall provide documentation and help so that retail investors and fintech learners can use it without prior training.

| ID | Requirement | Status / Trace |
| --- | --- | --- |
| DOC-1 | The system shall provide a help page that explains each main feature (accounts, ticker search, research brief, watchlists and alerts, portfolios, AI chat). | **Partial** — `/vision` (`SCRUM-130`) explains mission, roadmap, and mockups; a dedicated `/help` page is **Out of scope (course)**. |
| DOC-2 | The system shall provide a glossary that explains financial and technical terms used in the interface (for example "sentiment score", "risk indicator", "forecast scenario"). | **Partial** — Inline `<Term>` tooltips and `INDICATOR_HELP` explain terms in-context; a standalone `/glossary` page is **Out of scope (course)**. |
| DOC-3 | The system shall show short contextual explanations (tooltips or info icons) next to any risk indicators, sentiment scores or forecasts that the system shows. | **Shipped** — `<Term>`, `RiskPanel`, `ForecastPanel`, `/explain/*` |
| DOC-4 | Every forecast and risk view shall display a short note that results are uncertain and are not investment advice. | **Shipped** — `DISCLAIMER` in `PanelFooter.tsx`, `BriefView.tsx`, `ChatView.tsx` |
| DOC-5 | The backend REST API shall be documented through an auto-generated OpenAPI page (provided by FastAPI). | **Shipped** — `/docs` (live on Railway backend) & `frontend/openapi.json` |
| DOC-6 | The repository shall contain a README with setup and run instructions (including Docker). | **Shipped** — [README.md](../README.md) & [backend/README.md](../backend/README.md) |
| DOC-7 | The AI chatbot shall tell users what it can and cannot do: it provides general, evidence-based suggestions from available data and analysis, does not rely on hunches or unsupported speculation, and does not provide personalized investment advice or guaranteed price targets. Research briefs shall show their sources. | **Shipped** — `CHAT_CAPABILITY_PREAMBLE`, `ADVICE_REFUSAL`, `BriefSource[]` |

Out of scope for now: video tutorials, a separate help-desk or chat support system, and standalone `/help` or `/glossary` pages.

### 3.8 Purchased Components

At this stage of the project no components are purchased.

The project uses free or open-source components and free tiers of external data services. If the project continues beyond the course, the following paid components may be considered:

- A paid market-data feed (for real-time instead of delayed prices).
- A paid news or fundamentals data provider.
- Paid usage of a large language model API for the research assistant.
- Cloud hosting for deployment.

Any purchase would require team approval and a check of the license terms (see 3.10).

### 3.9 Interfaces

#### 3.9.1 User Interfaces

- The system provides a web-based Linear-style dark UI built with Next.js 15, React 19, and TypeScript, usable in current desktop browsers (Chrome, Firefox, Edge, Safari) and responsive down to `360 px`.
- Shipped screens on `main`: `/search` (stock search), `/stocks/[symbol]` (quote, 1W–1Y price chart, news, add-to-watchlist), `/stocks/[symbol]/brief` (structured brief, `RiskPanel`, `ForecastPanel`), `/ai-chat` and `/stocks/[symbol]/chat` (AI chat), `/watchlist` (Watchlist CRUD with empty state & confirmation), `/login`, `/register`, the header account menu (sign out & account deletion, `SCRUM-141`), and `/vision` (`SCRUM-130`).
- `/portfolio` currently renders a placeholder (`SCRUM-105`, backend API ready); full portfolio UI is moved to Next Semester.
- Planned Sprint 9 & Next Semester additions: dedicated landing page at `/` (`SCRUM-131/132`), persistent floating AI chat widget (`SCRUM-133`), portfolio UI, price alerts & notifications UI, event-driven news feed, OHLC candlestick chart, backtest views, expanded mobile support, and motion/animations.
- Alerts are described as price alerts and never suggest buying or selling; all UI copy uses neutral wording ("insights", "scenarios", "risk").

#### 3.9.2 Hardware Interfaces

The system has no special hardware interfaces. It runs on containerized server hardware (Docker / Railway) and is accessed from standard computers or mobile devices with a web browser.

#### 3.9.3 Software Interfaces

| Interface | Description |
| --- | --- |
| Frontend to backend | The Next.js frontend calls `/api/...` on its own origin; `frontend/src/middleware.ts` proxies requests at runtime to `BACKEND_INTERNAL_URL` (FastAPI REST/JSON). |
| Market data provider | `MarketDataConnector` protocol implemented by `YFinanceMarketDataConnector` (live Yahoo Finance delayed quotes, candles, search) and `DemoMarketDataConnector` (deterministic offline/test connector). |
| News provider | Yahoo Finance ticker news via `YFinanceMarketDataConnector.news` and `NewsService` (`GOOD`/`BAD`/`NEUTRAL` headline labeling via `LLMConnector.news_feed`). |
| Analytics / quantitative models | Deterministic Python calculations in `backend/app/services/finance.py`: `risk-v2` composite risk score (volatility, beta, 52w position, sentiment, max drawdown, liquidity) and `forecast-v2` lognormal GBM quantile scenarios (`MU = 0.07`). |
| Database | SQLAlchemy 2.0 (async) + Alembic (`0001`–`0003`): PostgreSQL 17/18 (`asyncpg`) in Docker Compose, CI, and Railway production; SQLite (`aiosqlite`) as the local development/test default. |
| LLM service | `LLMConnector` protocol implemented by `GroqLLMConnector` (Groq API with advice guardrails and retries) and `DisabledLLMConnector` (deterministic no-network fallback). |

The external providers shall be accessed through adapter classes so that a provider can be replaced without changing the rest of the system.

#### 3.9.4 Communications Interfaces

- All communication between browser and server shall use HTTPS.
- Data shall be exchanged in JSON format.
- Timestamps shall be stored and transmitted in UTC (ISO 8601).
- External API keys shall be stored in environment variables and never committed to the repository.

### 3.10 Licensing Requirements

- **Project license:** The team shall choose and add a license file (for example MIT) to the repository.
- **Open-source components:** All third-party libraries (for example FastAPI, React, Next.js and the NLP/ML libraries) shall only be used under their own licenses. The team shall check that these licenses allow the intended use and shall keep a list of dependencies and their licenses.
- **Data providers:** Free tiers of market and news APIs often restrict redistribution and the display of real-time exchange data. The system shall respect the terms of each provider, including rate limits and attribution rules.
- **Real-time data:** Displaying real-time exchange data publicly may require a paid license. Until one is obtained, the system shall use free or delayed data.

### 3.11 Legal, Copyright and Other Notices

- **Not investment advice:** The system is an educational and research tool. Nothing it shows is personalized investment advice, a recommendation, or a guarantee of future performance. This notice shall be visible in the interface and in the documentation.
- **Data accuracy:** Market data, news and analysis come from third-party sources and models. They may be delayed, incomplete or wrong. The team accepts no liability for decisions based on them.
- **Copyright:** (c) 2026 WolfStreet Signal team. Third-party names and trademarks belong to their owners.
- **News content:** News articles belong to their publishers. The system shall show headlines, short summaries and links to the original source rather than copying full articles.
- **Personal data:** The system provides user accounts (register, log in, log out) and stores user data such as watchlists, alerts and portfolios. This data shall be handled according to applicable data-protection law (for example GDPR). The system shall store only the data it needs, and passwords shall never be stored in plain text.
- **Legal review:** A legal review of disclaimers and interface wording would be needed before any public launch.

### 3.12 Applicable Standards

| Area | Standard or convention | How it applies |
| --- | --- | --- |
| Requirements documentation | ISO/IEC/IEEE 29148 | Structure and quality of this SRS (the template follows the Rational Unified Process SRS). |
| Software quality | ISO/IEC 25010 | Basis for the quality requirements (usability, reliability, performance, supportability). |
| Modeling | UML 2.x | Use case diagram in section 2.2. |
| Accessibility | WCAG 2.1 level AA | Target for the web interface. |
| Web security | OWASP Top 10 | Guidance for secure development of the web application and API. |
| API description | OpenAPI 3 | REST API documentation. |
| Data formats | JSON, ISO 8601 / UTC | Data exchange and timestamps. |
| Data protection | GDPR (if applicable) | Handling of any personal data. |
| Version control | Git with GitHub | All documentation and code are versioned; documentation is kept separate from code. |

## 4. Supporting Information

### 4.1 Revision History

The revision history of this document (author, date and changes) is kept in the Git commit history of this repository.

### 4.2 Excluded Features (Non-Goals)

The following are explicitly not part of the planned system:

- Trading of any kind (no buying or selling, no broker connection).
- Bank connections or payments.
- Personalized buy/sell advice. The system shows forecast scenarios and risk, never a recommendation or a single price target.
- Social features between users.
- Complex role-based access control.

The administration use cases (`Manage LLM` and `Manage stock data API`) remain dotted/deferred in Section 2.2. Remaining and newly added enhancements (`Manage portfolios (UI)`, `Manage price alerts (UI)`, `View candlestick graph`, `View event-driven news feed`, `Run backtest evaluation`, `AI learning & adaptive models`, `Mobile support`, and `Graphical UI & motion effects`) are shown with dashed ovals for the next semester.

### 4.3 Assumptions and Open Issues

| ID | Item | Status |
| --- | --- | --- |
| A-1 | Free or delayed data is sufficient for the first release. | Assumption (Confirmed via `yfinance` with `delayed: true`) |
| A-2 | Final choice of market data, news, database, and LLM providers. | Resolved (`yfinance` for market/news, Groq for LLM, PostgreSQL/SQLite via SQLAlchemy; all replaceable via adapter protocols) |
| A-3 | Choice of project license. | Resolved (MIT) |
| A-4 | Notation of the use case diagram (section 2.2): solid ovals in bold dashed box = Semester 1 scope (shown in live demo), dashed ovals = next semester (not in demo), dotted ovals = deferred (administration). | Agreed |
| A-5 | Accounts are limited to register, log in, log out, and delete account, with no complex role-based access. | Assumption |
| A-6 | Production hosting for the course release runs on Railway (Postgres 18 + FastAPI backend + Next.js frontend) with `sleepApplication: true` on free-tier services; cold starts after idle may take a few seconds. | Agreed |

### 4.4 Related Documents

- Use case diagram: `documentation/Media/UseCaseDiagram.jpg`
- Project blog: https://wolfstreeetsignalblog.wordpress.com/
