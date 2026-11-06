# Database (Supabase / PostgreSQL)

Schema is managed as SQL migrations in [`supabase/migrations/`](../supabase/migrations/) and applied with the Supabase CLI.

## Multi-tenancy model

Every authenticated user (Supabase Auth → `auth.users`) gets a row in `public.profiles` (created automatically by the `on_auth_user_created` trigger). All user-owned tables reference `profiles(id)`, and Row Level Security (RLS) scopes every row to `auth.uid()` — so with many users, each user only ever sees their own devices, telemetry, profiles, logs, and settings.

```mermaid
erDiagram
    auth_users ||--|| profiles : "1:1 (trigger)"
    profiles ||--o{ devices : owns
    profiles ||--o{ automation_profiles : owns
    profiles ||--o{ user_activity_logs : generates
    profiles ||--|| user_settings : has
    devices ||--o{ device_api_keys : authenticates
    devices ||--o{ telemetry : sends
    devices ||--o{ device_logs : emits
```

## Tables

| Table | Migration | Owner | Written by |
| --- | --- | --- | --- |
| `profiles` | [0001](../supabase/migrations/0001_init_schema.sql) | user (self) + admin read | trigger / user |
| `devices` | [0002](../supabase/migrations/0002_devices_and_api_keys.sql) | user (own devices) | user / API |
| `device_api_keys` | [0002](../supabase/migrations/0002_devices_and_api_keys.sql) | — (no client policies) | HTTP API (service role) |
| `telemetry` | [0003](../supabase/migrations/0003_telemetry.sql) | user (own devices) | HTTP API (service role) |
| `automation_profiles` | [0004](../supabase/migrations/0004_automation_profiles.sql) | user (own) | user |
| `device_logs` | [0005](../supabase/migrations/0005_logs_and_settings.sql) | user (own devices) | HTTP API (service role) |
| `user_activity_logs` | [0005](../supabase/migrations/0005_logs_and_settings.sql) | user (own) | user / API |
| `user_settings` | [0005](../supabase/migrations/0005_logs_and_settings.sql) | user (own) | user |

## RLS strategy

- **User-owned rows**: policies check `auth.uid() = user_id` (directly or via `devices.user_id`).
- **Admins**: `profiles.role = 'admin'` grants read-only access to all users' data.
- **Service-role writes**: `telemetry`, `device_logs`, `device_api_keys` have no insert/update/delete policies — the Next.js HTTP API writes them with the `SUPABASE_SERVICE_ROLE_KEY`, which bypasses RLS. Devices never talk to the DB directly.

## Applying migrations

### Production (automatic — Vercel Build Command)

Migrations are applied automatically on every Vercel deployment, **before** the Next.js build. The Vercel Build Command is:

```bash
npx supabase link --project-ref $SUPABASE_PROJECT_ID && npx supabase db push && next build
```

```mermaid
flowchart LR
    A[Push / deploy to Vercel] --> B["supabase link\n--project-ref"]
    B --> C["supabase db push\n(applies pending migrations)"]
    C --> D[(Supabase prod)]
    D --> E["next build"]
```

Required Vercel environment variables (Project → Settings → Environment Variables, build-time only — never used by the app itself):

| Variable | Description |
| --- | --- |
| `SUPABASE_PROJECT_ID` | Supabase project ref (from the project URL) |
| `SUPABASE_ACCESS_TOKEN` | Supabase personal access token (dashboard → Account → Access Tokens) |
| `SUPABASE_DB_PASSWORD` | Database password of the Supabase project |

The CLI tracks applied migrations in the service table `supabase_migrations.schema_migrations`, so repeated `db push` runs are idempotent — only new files in [`supabase/migrations/`](../supabase/migrations/) are applied.

### Local / manual

```bash
# one-time setup
supabase login
supabase link --project-ref <PROJECT_REF>

# apply pending migrations to the remote (production) project
npm run db:push        # in apps/web, or: supabase db push

# inspect applied/pending migrations
npm run db:status

# regenerate TypeScript types after schema changes
npm run db:types
```

## Scaling notes

- `telemetry` is indexed by `(device_id, ts desc)`; partition monthly by `ts` when volume grows (per [architecture](architecture.md) key decisions).
- `device_logs` and `user_activity_logs` are indexed by `(device_id|user_id, ts desc)`; consider a retention policy (e.g. delete rows older than 90 days via a scheduled function).
