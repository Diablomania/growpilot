-- ============================================================================
-- Migration 0002: Devices and device API keys
--
-- Each user owns many devices. Devices authenticate to the HTTP API with a
-- unique API key; only its SHA-256 hash is stored (see docs/architecture.md,
-- "Device Authentication").
-- ============================================================================

-- ---------------------------------------------------------------------------
-- devices — physical/virtual grow boxes owned by a user
-- ---------------------------------------------------------------------------
create table public.devices (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  name         text not null,
  model        text,
  status       text not null default 'offline'
               check (status in ('online', 'offline', 'error')),
  last_seen_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, name)
);

comment on table public.devices is
  'Grow-box devices. Each device belongs to exactly one user (multi-tenant).';

create trigger devices_set_updated_at
  before update on public.devices
  for each row execute function public.set_updated_at();

create index devices_user_id_idx on public.devices (user_id);

-- ---------------------------------------------------------------------------
-- device_api_keys — hashed API keys for device -> API authentication
-- ---------------------------------------------------------------------------
create table public.device_api_keys (
  id           uuid primary key default gen_random_uuid(),
  device_id    uuid not null references public.devices (id) on delete cascade,
  key_hash     text not null unique,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at   timestamptz
);

comment on table public.device_api_keys is
  'SHA-256 hashes of device API keys. No client-facing policies: only the
   service-role key (HTTP API backend) may read/write this table.';

create index device_api_keys_device_id_idx on public.device_api_keys (device_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.devices enable row level security;

create policy "devices_select_own"
  on public.devices for select
  using (auth.uid() = user_id);

create policy "devices_insert_own"
  on public.devices for insert
  with check (auth.uid() = user_id);

create policy "devices_update_own"
  on public.devices for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "devices_delete_own"
  on public.devices for delete
  using (auth.uid() = user_id);

create policy "devices_admin_read_all"
  on public.devices for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- API keys are managed exclusively by the backend (service role bypasses RLS).
alter table public.device_api_keys enable row level security;
-- Intentionally no policies: anon/authenticated roles are denied everything.
