# Architecture

## Components

1. **Device (ESP32)** — reads sensors, controls actuators, sends telemetry to the server, and receives automation profiles.
2. **Web Platform ([`apps/web`](../apps/web/))** — Next.js 15:
   - HTTP API for the device (telemetry ingestion, profile delivery)
   - Web dashboard for users and admins
3. **Database (Supabase / PostgreSQL)** — telemetry, users, admins, devices, automation profiles.
4. **Simulator ([`tools/simulator`](../tools/simulator/))** — device emulation during development.

## Data Flows

```mermaid
sequenceDiagram
    participant D as Device (ESP32)
    participant A as API (apps/web)
    participant DB as Supabase (Postgres)
    participant U as User (browser)

    D->>A: POST /api/telemetry (JSON, device key)
    A->>DB: write telemetry
    U->>A: open dashboard
    A->>DB: read telemetry / profiles
    DB-->>A: data
    A-->>U: display
    U->>A: change automation profile
    A->>DB: save profile
    D->>A: GET /api/profile (polling)
    A-->>D: current profile
```

## Key Decisions

- **Supabase (PostgreSQL)** — single service: Database + Auth + RLS + Realtime. The free tier covers the design phase and early production.
- **Device Authentication** — unique API key per device (hash stored in the database).
- **Telemetry** — `telemetry` table indexed by `(device_id, ts)`; partitioned monthly if necessary.
- **Hosting** — Vercel (Next.js). Lint/build checks run via GitHub Actions (see [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)); DB migrations do **not** use GitHub Actions.
- **DB migrations** — applied automatically on every Vercel deployment, before the build: the Build Command runs `npx supabase link --project-ref $SUPABASE_PROJECT_ID && npx supabase db push --remote --yes && next build`. The `--yes` flag is required for non-interactive CI. Required Vercel env vars (Production): `SUPABASE_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN` (Fine-Grained, no expiry), `SUPABASE_DB_PASSWORD`. Details: [`docs/database.md`](database.md).
- **Schema source of truth** — SQL migrations in [`supabase/migrations/`](../supabase/migrations/); never edit the production database manually.
