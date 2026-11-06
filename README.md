# 🌱 GrowPilot

**GrowPilot** is an automated seedling cultivation system: an ESP32-based controller with sensors and actuators, a web platform for monitoring and control, and an HTTP API for device telemetry.

This repository is a **monorepo** containing all project components:

| Directory | Contents |
| --- | --- |
| [`apps/web/`](apps/web/) | Website and HTTP API (Next.js 15, TypeScript) |
| [`firmware/esp32/`](firmware/esp32/) | Controller firmware (ESP32) |
| [`hardware/`](hardware/) | Electrical schematics, PCB, BOM |
| [`mechanical/`](mechanical/) | Enclosure, drawings, CAD |
| [`docs/`](docs/) | Architecture, API protocol, roadmap, testing |
| [`tools/simulator/`](tools/simulator/) | Device simulator (development without hardware) |

## How the components interact

```mermaid
flowchart LR
    HW["ESP32 controller<br/>sensors + actuators"] -->|"HTTPS / JSON"| API["HTTP API<br/>(apps/web)"]
    API -->|"telemetry writes"| DB[("Supabase<br/>PostgreSQL")]
    UI["Web dashboard<br/>(apps/web)"] -->|"read / manage"| DB
    SIM["Device simulator<br/>(tools/simulator)"] -->|"emulates device"| API
```

Details: [`docs/architecture.md`](docs/architecture.md)

## Quick start (web)

```bash
cd apps/web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Database & deployments

- Schema is managed as SQL migrations in [`supabase/migrations/`](supabase/migrations/) — see [`docs/database.md`](docs/database.md).
- **CI/CD:** DB migrations are applied automatically during the Vercel build — no GitHub Actions involved. The Vercel Build Command runs **before** `next build`:
  `npx supabase link --project-ref $SUPABASE_PROJECT_ID && npx supabase db push --remote --yes && next build`.
  The `--yes` flag is critical in CI: it auto-confirms the migration prompt, otherwise the non-interactive build would hang.
- Required Vercel environment variables (Production): `SUPABASE_PROJECT_ID`, `SUPABASE_ACCESS_TOKEN` (Fine-Grained token for this project, no expiry), `SUPABASE_DB_PASSWORD` — build-time only.
- [`supabase/config.toml`](supabase/config.toml) must stay compatible with the CLI used by `npx` in the build: the deprecated `[inbucket]` block is replaced with `[local_smtp]`.

## Documentation

- [Architecture](docs/architecture.md)
- [Database](docs/database.md)
- [API protocol: device ↔ server](docs/api.md)
- [Roadmap](docs/roadmap.md)
- [Testing](docs/testing.md)

## License

© GrowPilot. All rights reserved.
