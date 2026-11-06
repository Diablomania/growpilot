-- ============================================================================
-- Migration 0005: Logs and per-user settings
--
-- device_logs        — device-side event log (per user's devices)
-- user_activity_logs — audit trail of user actions in the dashboard
-- user_settings      — per-user dashboard preferences (JSON)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- device_logs
-- ---------------------------------------------------------------------------
create table public.device_logs (
  id        bigint generated always as identity primary key,
  device_id uuid not null references public.devices (id) on delete cascade,
  ts        timestamptz not null default now(),
  level     text not null default 'info'
            check (level in ('debug', 'info', 'warn', 'error')),
  message   text not null,
  payload   jsonb
);

comment on table public.device_logs is
  'Device event log. Written via the HTTP API (service role); users read logs
   of their own devices.';

create index device_logs_device_ts_idx on public.device_logs (device_id, ts desc);
create index device_logs_level_idx on public.device_logs (level);

alter table public.device_logs enable row level security;

create policy "device_logs_select_own"
  on public.device_logs for select
  using (
    exists (
      select 1 from public.devices d
      where d.id = device_logs.device_id and d.user_id = auth.uid()
    )
  );

create policy "device_logs_admin_read_all"
  on public.device_logs for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- No insert/update/delete policies: written by the HTTP API (service role).

-- ---------------------------------------------------------------------------
-- user_activity_logs
-- ---------------------------------------------------------------------------
create table public.user_activity_logs (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  ts        timestamptz not null default now(),
  action    text not null,
  entity    text,
  entity_id uuid,
  metadata  jsonb
);

comment on table public.user_activity_logs is
  'Audit trail of user actions (login, profile change, device CRUD, ...).';

create index user_activity_logs_user_ts_idx on public.user_activity_logs (user_id, ts desc);

alter table public.user_activity_logs enable row level security;

create policy "user_activity_logs_select_own"
  on public.user_activity_logs for select
  using (auth.uid() = user_id);

create policy "user_activity_logs_insert_own"
  on public.user_activity_logs for insert
  with check (auth.uid() = user_id);

create policy "user_activity_logs_admin_read_all"
  on public.user_activity_logs for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- ---------------------------------------------------------------------------
-- user_settings — one row per user (dashboard preferences)
-- ---------------------------------------------------------------------------
create table public.user_settings (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  settings   jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.user_settings is
  'Per-user dashboard preferences (theme, units, notification settings, ...).';

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

create policy "user_settings_select_own"
  on public.user_settings for select
  using (auth.uid() = user_id);

create policy "user_settings_insert_own"
  on public.user_settings for insert
  with check (auth.uid() = user_id);

create policy "user_settings_update_own"
  on public.user_settings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
