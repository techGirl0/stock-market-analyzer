# Risk Register — WolfStreet Signal

*Living document. One row per risk: likelihood (L/M/H), impact (L/M/H),
mitigation, owner, status, and the review trail. **Back-fill note:** the
register was created on 2026-12-04 (SCRUM-138); rows marked "back-filled"
were reconstructed from what actually happened during the project — the
mitigations listed are the ones the team really applied, visible in the
repository and Jira. From Sprint 9 onward the register is reviewed weekly and
the review is logged in the Last reviewed column.*

## Register

| # | Risk | L | I | Mitigation (what we actually did) | Owner | Status | First seen | Last reviewed |
|---|---|---|---|---|---|---|---|---|
| 1 | **LLM free-tier rate limit during the demo** — Groq's free tier throttles, the AI demo fails live | M | H | Per-user research rate limiter (10/min), readable 429 responses, disabled-provider fallback answer, demo script rehearses the rate-limit message (SCRUM-140) | Ayush | Mitigated | 2026-11-17 | 2026-12-04 (back-filled) |
| 2 | **Market-data provider outage or bad data** — no licensed feed; Yahoo endpoints change shape | M | H | Provider Adapter pattern (Protocol interface); stale-cache serving with explicit `availability` flags; contract tests with recorded real responses (SCRUM-119); data never defaulted — unavailability is reported | Ayush | Mitigated | 2026-11-12 | 2026-12-04 (back-filled) |
| 3 | **Secrets exposure** — a real API key reaches the repository | L | H | Secrets only in untracked env files; `.gitignore` covers all env shapes; deterministic deny rules + guard hook in the assistant tooling; gitleaks scans full history in CI on every PR (passed every run) | Ayush | Mitigated | 2026-11-05 | 2026-12-04 (back-filled) |
| 4 | **Scope creep vs. course deadline** — the SRS describes more than one semester can deliver | H | M | MVP scoping in the SRS (SCRUM-13): December scope vs June long-term vision, colour-marked in the use case diagram; June use cases explicitly out of project scope (SRS §4.2) | Ivan | Mitigated | 2026-11-04 | 2026-12-04 (back-filled) |
| 5 | **AI gives investment advice** — regulatory/ethical line for an educational platform | M | H | Guardrails on both directions: advice *requests* refused with a risk-score alternative; advice *phrases* in output replaced; system prompt forbids advice; 36 BDD scenarios include the refusal paths; disclaimer on every AI response | Ayush | Mitigated | 2026-11-17 | 2026-12-04 (back-filled) |
| 6 | **Regression on "Done" features** — the search page was stubbed after its ticket closed (SCRUM-104, commit 9714d8b) | M | M | Found by code audit 2026-12-01, recorded on the ticket, restored (commit 9307f54); lesson applied: BDD scenarios pin the API behavior; the audit sweep became part of the workflow | Ayush | Occurred & closed | 2026-12-01 | 2026-12-04 (back-filled) |
| 7 | **Demo depends on a local machine** — nothing deployed publicly | M | H | Resolved: automated Railway deployment on merge to `main`; live URL rehearsed end-to-end 2026-12-04 (SCRUM-140); no local Docker dependency for the demo | Ivan | Closed | 2026-11-22 | 2026-12-04 (back-filled) |
| 8 | **AI hallucinating figures** — generated briefs state numbers not in the data | M | H | Figure-mismatch filter strips lines whose dollar figures don't match snapshot evidence (±5%); prompts instruct "state which data item it comes from"; unavailable data must be reported as unavailable | Ayush | Mitigated | 2026-11-17 | 2026-12-04 (back-filled) |
| 9 | **Database data loss / migration drift** — schema changes break the live DB | L | H | Alembic migrations run automatically on container start; migration tests against a real PostgreSQL in CI verify the schema and delete cascades | Ayush | Mitigated | 2026-11-20 | 2026-12-04 (back-filled) |
| 10 | **Team availability in the final week** — presentation week overlaps other exams | M | M | Sprint 9 scoped to demo polish only; every remaining grading gap has a ticket with an owner and the sprint ends before the presentation | All | Open — monitor weekly | 2026-12-03 | 2026-12-04 |

## Top 3 for the presentation slide

1. **Free-tier LLM limits** → per-user budget, readable 429s, rehearsed fallback (risk #1)
2. **Unreliable market data** → swappable provider behind one interface, stale-serving with honest availability flags, contract tests (risk #2)
3. **The advice line** → guardrails in both directions, BDD-pinned refusal behavior, disclaimers everywhere (risk #5)

## Weekly review log

- **2026-12-04:** Register created (SCRUM-138); rows 1–9 back-filled from
  project history with the mitigations actually applied; row 10 added as the
  only currently-open risk. Next review: 2026-12-09 (end of Sprint 9).
