-- ============================================================================
-- Migration 0003: Telemetry
--
-- Time-series sensor data written by the HTTP API (service role) on behalf of
-- devices. Indexed by (device_id, ts desc) per docs/architecture.md.
-- If volume grows, this table can be partitioned monthly by ts.
-- ============================================================================

create table public.telemetry (
  id               bigint generated always as identity primary key,
  device_id        uuid not null references public.devices (id) on delete cascade,
  ts               timestamptz not null default now(),
  temperature_c    numeric(5, 2),
  humidity_pct     numeric(5, 2),
  co2_ppm          integer,
  soil_moisture_pct numeric(5, 2),
  ph               numeric(4, 2),
  light_lux        integer,
  water_level_pct  numeric(5, 2),
  payload          jsonb,
  created_at       timestamptz not null default now()
);

comment on table public.telemetry is
  'Sensor readings per device. Written only via the HTTP API (service role).';

-- Main access pattern: latest readings / range queries per device.
create index telemetry_device_ts_idx on public.telemetry (device_id, ts desc);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.telemetry enable row level security;

-- Users read telemetry of their own devices only.
create policy "telemetry_select_own"
  on public.telemetry for select
  using (
    exists (
      select 1 from public.devices d
      where d.id = telemetry.device_id and d.user_id = auth.uid()
    )
  );

create policy "telemetry_admin_read_all"
  on public.telemetry for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- No insert/update/delete policies: telemetry is written exclusively by the
-- HTTP API using the service-role key, which bypasses RLS.
