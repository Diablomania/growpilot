-- ============================================================================
-- Migration 0004: Automation profiles
--
-- Per-user automation configurations delivered to devices via
-- GET /api/profile (see docs/architecture.md data flows).
-- ============================================================================

create table public.automation_profiles (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  device_id  uuid references public.devices (id) on delete set null,
  name       text not null,
  is_active  boolean not null default false,
  config     jsonb not null default '{}'::jsonb,
  version    integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

comment on table public.automation_profiles is
  'Automation configuration per user, optionally bound to a device.
   config holds thresholds/schedules as JSON; version increments on change.';

create trigger automation_profiles_set_updated_at
  before update on public.automation_profiles
  for each row execute function public.set_updated_at();

create index automation_profiles_user_id_idx on public.automation_profiles (user_id);
create index automation_profiles_device_id_idx on public.automation_profiles (device_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.automation_profiles enable row level security;

create policy "automation_profiles_select_own"
  on public.automation_profiles for select
  using (auth.uid() = user_id);

create policy "automation_profiles_insert_own"
  on public.automation_profiles for insert
  with check (auth.uid() = user_id);

create policy "automation_profiles_update_own"
  on public.automation_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "automation_profiles_delete_own"
  on public.automation_profiles for delete
  using (auth.uid() = user_id);

create policy "automation_profiles_admin_read_all"
  on public.automation_profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
