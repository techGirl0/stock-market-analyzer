# Cost Estimation — Function Points, Time, and Estimate vs. Actual

*Method and sources: ticket estimates from the Jira issue descriptions; actual
hours from Jira worklogs summed **per worklog author** (1d = 8h), retrieved
2026-12-05. In-flight tickets are excluded. The same content backs the
presentation slide; this document is the reproducible record.*

## 1. Function points → time

Unadjusted function-point count for the delivered scope, using standard
average-complexity weights (ILF×7, EIF×5, EI×4, EO×5, EQ×4):

| Type | Delivered items | Count | Weight | FP |
|---|---|---:|---:|---:|
| Internal logical files | 8 tables: users, refresh tokens, watchlists + items, portfolios + holdings, alerts + deliveries | 8 | 7 | 56 |
| External interfaces | market-data provider, LLM provider, news feed | 3 | 5 | 15 |
| External inputs | register, login, refresh, logout, delete account, watchlist / portfolio / alert CRUD, chat, brief, 3 explain endpoints | 20 | 4 | 80 |
| External outputs | quote, history, news, risk, forecast, brief-PDF, reads of watchlist / portfolio / alerts / notifications | 10 | 5 | 50 |
| External inquiries | search, health, listings | 5 | 4 | 20 |
| **Total** | | | | **221 FP** |

**Time per FP:** 363 h 39 m logged ÷ 221 FP ≈ **1.6 h/FP**. At any internal
hourly rate, the cost of the delivered scope falls straight out of the
tracker — "time is money" is a division here, not a slogan.

## 2. Estimate vs. actual (completed tickets with both values)

| Ticket | Work | Estimated | Actual | Variance | Note |
|---|---|---:|---:|---:|---|
| SCRUM-86 | Deploy CRUD to a public server (Ivan) | 6h | 6h | 0% | estimate held exactly |
| SCRUM-88 | Behave screencast (Ivan) | 2h | 0.5h | −75% | recording went faster than planned |
| SCRUM-103 | Watchlist screens (Sediqa) | 8h | 28h | +250% | grew to include the dark-theme rework and dialog polish beyond the original scope |
| SCRUM-104 | Search page (Elahe) | 5h | 11h | +120% | includes the post-Done regression repair |
| SCRUM-105 | Stock dashboard (Elahe) | — | 26h | — | actual logged; estimate not recorded on the ticket |
| SCRUM-118 | Deployment configuration (Ayush) | 4h | 2.5h | −38% | compose contract smaller than feared |
| SCRUM-119 | Provider adapter (Ayush) | 8h | 3h | −63% | the connector boundary already existed; only the adapter + tests were new |
| SCRUM-130 | Vision page (Elahe) | 4h | 6h | +50% | visuals sourcing added on top of the original 3h estimate |
| SCRUM-132 | Chat widget (Elahe) | 8h | 5h | −38% | reused the existing chat endpoint and SafeMarkdown |
| SCRUM-134 | SRS scope refresh (Ivan, Ayush) | 4h | 4.5h | +13% | SRS rework plus the Sprint 9 status alignment |
| SCRUM-136 | This estimation analysis (Ayush) | 3h | 2h | −33% | data was already in Jira; the analysis is extraction, not estimation |
| SCRUM-137 | RUP test document (Ayush) | 3h | 2h | −33% | the suites already existed; the document describes them |
| SCRUM-138 | Risk register (Ayush) | 3h | 2h | −33% | back-fill from history, not new analysis |
| SCRUM-139 | Coverage + metrics (Ayush) | 3h | 2h | −33% | coverage was already at 81%; the gate and snapshot formalized it |
| SCRUM-140 | Demo rehearsal + script (Ayush) | 3h | 3h | 0% | held exactly, including the scope-alignment rework |
| SCRUM-143 | Frontend cleanup pass 2 (Ayush) | 3h | 3h | 0% | held exactly |

## 3. The honest takeaway

Backend and infrastructure estimates held or came in **under** — the
Provider-Adapter / Protocol boundaries are why SCRUM-119 cost 3h against an
8h estimate, and the documentation tickets came in at −33% because the
artifacts they describe (test suites, coverage, history) already existed. The
architecture paid for itself in estimate accuracy.

Frontend UI work ran **over** when "done" quietly grew to include visual
polish the estimate never covered — SCRUM-103 at +250% is the extreme case.
The team applied the lesson in the same semester: the later Sprint 9
frontend tickets (130–143) carry bigger estimates with explicit
visual-quality acceptance criteria, and their variances collapsed to
between −38% and +50%, with the last two tickets at exactly 0%.

One gap to own in the presentation: early tickets (e.g. SCRUM-105) were
closed without an estimate in Jira, which is why the comparison covers the
tickets that have both values — the practice of estimating *before* working
only became consistent from Sprint 8 onward.
