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

The Vercel Build Command applies pending DB migrations before building:

```bash
npx supabase link --project-ref $SUPABASE_PROJECT_ID && npx supabase db push && next build
```

Details: [`docs/database.md`](../../docs/database.md).
