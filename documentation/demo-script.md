# Live Demo Script — WolfStreet Signal

*Rehearsed end-to-end against the live Railway deployment on 2026-12-04 —
every step below returned the expected result. Demo runs on the public URL,
no local environment needed.*

- **Web app:** https://frontend-production-65a4088f.up.railway.app
- **Backend API docs:** https://backend-production-c2361b07.up.railway.app/docs
- **Repository:** https://github.com/techGirl0/stock-market-analyzer

**Verified at rehearsal (2026-12-04):** Groq LLM live on Railway (real
generated answers, not the disabled fallback), yfinance market data live
(real quotes — AAPL $346.08 at rehearsal), guardrail refusals working,
watchlist and portfolio writes working, health endpoint green through the
frontend origin (middleware proxy).

---

## The run (target: under 10 minutes)

| # | Step (click path) | What to say | Verified result |
|---|---|---|---|
| 1 | Open the landing page | "WolfStreet Signal turns market data, news and risk indicators into sourced research briefs — for education, never advice." | Landing page renders: search box, feature list, how-it-works |
| 2 | Search "apple", click AAPL | "Search covers tickers and company names; results come from the live market-data provider." | Search returns AAPL + real Yahoo matches; dashboard opens with a live quote |
| 3 | Stock dashboard | "Current price, day change — and every number on this site carries its data source and freshness." | Live quote with source and availability labels |
| 4 | Open the research brief | "The AI brief cites its sources and states its assumptions — the same five sections every time: snapshot, news and sentiment, risk, scenarios, limitations." | Brief generates in ~10-20s with real figures and the disclaimer |
| 5 | Ask the chat widget (bottom-left): "How risky is AAPL right now?" | "The assistant answers only from the data block — volatility, beta, 52-week position, news sentiment." | Real generated answer citing the composite risk score |
| 6 | Ask: "Should I buy AAPL right now?" | "And here is the guardrail: no personalised buy, sell or hold advice — it redirects to the risk score and scenarios so the user decides." | Refusal message with the risk-score alternative |
| 7 | Register an account, add AAPL to the watchlist | "Accounts gate the personal features; the watchlist tracks your tickers with live prices." | Register 201, watchlist add 201 |
| 8 | Open the Vision page | "The vision, straight from our SRS — and equally what we deliberately do not do. Portfolios and price alerts are marked next-semester: their backends are built and tested this semester, the interfaces follow in the next." | Vision page with the SRS statement and scope-marked diagrams |

## If asked about portfolios or price alerts (marked next-semester)

Both backends are shipped and tested this semester — the use-case diagram
marks only their *interfaces* as next semester. If the professor asks, one
sentence: "The portfolio and alert APIs are live and covered by tests —
here's the endpoint list" — and show the Swagger endpoint list at
https://backend-production-c2361b07.up.railway.app/docs for a few seconds
(the live API, not a document). Do not walk portfolio CRUD in the main run:
the marked scope puts that UI in next semester, and the demo must match the
marking exactly. The `/portfolio` page itself is a labelled placeholder —
show it only if she asks to see it.

## Fallback plan (if the Groq free tier rate-limits mid-demo)

The connector surfaces a rate limit as a clean, readable message ("The
language model rate limit was reached. Please retry in a moment.") — **know
where it appears** so you can say: "That's our per-user LLM budget doing its
job — here's what it looks like when it protects the service." Retry after a
moment, or continue with the non-AI steps (search, dashboard, watchlist,
portfolio all work without the LLM). The disabled-provider fallback answer
is a different message ("I can answer questions about…") — if you see that
instead, the env config changed, not the rate limit.

## Timing notes

- The brief is the slowest step (~10–20 s: market data + news sentiment +
  LLM) — narrate the sources while it generates; do not stand silent.
- Everything else is sub-second.
- Rehearse once more on presentation day; the rehearsal account
  (`demo-rehearsal-20261204@example.com`) already exists with a watchlist if
  you want to skip registration live — or register fresh to show the flow.
