# EER model

The current EER diagram is [`../Media/eer-model.svg`](../Media/eer-model.svg).
It covers the eight tables created by Alembic revisions `0001_initial_schema`,
`0002_portfolios`, and `0003_alerts` in `backend/migrations/versions/`.
Update the diagram whenever those migrations change.

## Verify the PostgreSQL schema

Start PostgreSQL with Docker Compose and apply all migrations:

```powershell
docker compose up -d postgres
cd backend
py -m alembic upgrade head
cd ..
```

Optionally export the live schema for comparison:

```powershell
docker compose exec postgres sh -c 'pg_dump --schema-only --no-owner -U "$POSTGRES_USER" "$POSTGRES_DB"' > documentation/db/schema.sql
```

## Maintain the diagram

The diagram should include all eight tables, their columns and data types,
primary and unique keys, and foreign-key relationships. Compare it with the
schema after `alembic upgrade head`; the first migration alone does not include
the portfolio and alert tables.
