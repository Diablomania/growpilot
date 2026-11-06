# Roadmap

## Phase 0 — Design (Current)

- [x] Web project (Next.js 15)
- [x] Monorepo structure
- [x] Supabase: schema (users, devices, profiles, telemetry) + RLS — migrations in [`supabase/migrations/`](../supabase/migrations/), see [`docs/database.md`](database.md)
- [ ] Supabase: apply migrations to the production project (`supabase link` + `npm run db:push`)
- [ ] Supabase: automated migration deployment (GitHub Actions workflow with `supabase db push`)
- [ ] API protocol (device ↔ server) — finalize [`docs/api.md`](api.md)
- [ ] Hardware: initial schematics, BOM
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
