# GrowPilot — Web

Website and HTTP API for the GrowPilot system: greenhouse monitoring dashboard, user and admin accounts, automation profiles, and device telemetry endpoints.

## Stack

- [Next.js](https://nextjs.org) 15 (App Router)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org)
- [ESLint](https://eslint.org)
- Supabase (PostgreSQL + Auth) — planned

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

## Environment variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (public, protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key (server only, never expose to the client) |

For local development use `.env.local` (not committed — see the root [`.gitignore`](../../.gitignore)).
