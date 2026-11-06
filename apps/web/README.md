# GrowPilot — Web

Website and HTTP API for the GrowPilot system: greenhouse monitoring dashboard, user and admin accounts, automation profiles, and device telemetry endpoints.

## Stack

- [Next.js](https://nextjs.org) 15 (App Router)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org)
- [ESLint](https://eslint.org)
- [Supabase](https://supabase.com) (PostgreSQL + Auth) — schema in [`supabase/migrations/`](../../supabase/migrations/), see [`docs/database.md`](../../docs/database.md)

## Quick start

Prerequisites: Node.js 18.18+ (20+ recommended), npm 9+.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:push` | Apply pending Supabase migrations to the linked project |
| `npm run db:migration` | Create a new migration file |
| `npm run db:status` | List applied/pending migrations |
| `npm run db:types` | Regenerate TypeScript types from the DB schema |

## Environment variables

Application runtime (see [`.env.example`](.env.example)):

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (public, protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key (server only, never expose to the client) |

Vercel deployment — automatic DB migrations during the Build Command (build-time only, never used by the app):

| Variable | Description |
| --- | --- |
| `SUPABASE_PROJECT_ID` | Supabase project ref |
| `SUPABASE_ACCESS_TOKEN` | Supabase personal access token |
| `SUPABASE_DB_PASSWORD` | Database password (required by `supabase db push`) |

For local development use `.env.local` (not committed — see the root [`.gitignore`](../../.gitignore)).

## Deployment (Vercel)

**CI/CD:** DB migrations are applied automatically during the Vercel build — no GitHub Actions involved. The Vercel Build Command runs **before** `next build`:

```bash
npx supabase link --project-ref $SUPABASE_PROJECT_ID && npx supabase db push --remote --yes && next build
```

> The `--yes` flag is critically important in CI: `supabase db push` otherwise prompts for interactive confirmation, which would hang the non-interactive Vercel build.

Required Vercel environment variables (Production scope, build-time only — never used by the app):

| Variable | Description |
| --- | --- |
| `SUPABASE_PROJECT_ID` | Supabase project ref |
| `SUPABASE_ACCESS_TOKEN` | Fine-Grained access token scoped to this project, no expiry |
| `SUPABASE_DB_PASSWORD` | Database password (required by `supabase db push`) |

[`supabase/config.toml`](../../supabase/config.toml) must stay compatible with the CLI resolved by `npx` in the build: the deprecated `[inbucket]` block is replaced with `[local_smtp]`.

Details: [`docs/database.md`](../../docs/database.md).
