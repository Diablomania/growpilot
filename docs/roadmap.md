# Roadmap

## Phase 0 — Design (Current)

- [x] Web project (Next.js 15)
- [x] Monorepo structure
- [x] Supabase: schema (users, devices, profiles, telemetry) + RLS — migrations in [`supabase/migrations/`](../supabase/migrations/), see [`docs/database.md`](database.md)
- [x] Supabase: automated migration deployment — Vercel Build Command runs `supabase db push --remote --yes` before `next build`, no GitHub Actions (see [`docs/database.md`](database.md))
- [x] Supabase: production deployment verified — migrations applied successfully on Vercel
- [x] API protocol (device ↔ server) — implemented in [`apps/web/src/app/api/`](../apps/web/src/app/api/), spec in [`docs/api.md`](api.md)
- [x] Hardware: initial schematics, BOM — KiCad project in [`hardware/schematics/`](../hardware/schematics/), BOM in [`hardware/bom/`](../hardware/bom/) (JLCPCB-ready)
- [ ] Hardware: PCB layout (from schematic, JLCPCB fabrication outputs)
- [ ] Device simulator

## Phase 1 — MVP

- [ ] ESP32 firmware: sensors + telemetry transmission
- [ ] Web: device registration, telemetry dashboard
- [ ] User accounts (Supabase Auth)
- [ ] Basic automation profiles

## Phase 2 — Future Development

- [ ] Alerts (deviations from target ranges)
- [ ] Admin panel
- [ ] Batch reports and seedling history
- [ ] Mobile experience / PWA
