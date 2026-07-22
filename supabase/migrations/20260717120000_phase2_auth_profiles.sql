-- Fase 2: organizações, perfis, helpers RLS e auditoria básica

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.user_role as enum (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'financeiro',
    'escritorio_externo',
    'advogado_externo',
    'leitura'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.user_status as enum (
    'active',
    'invited',
    'blocked',
    'inactive'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.organization_status as enum (
    'active',
    'inactive',
    'suspended'
  );
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  legal_name text,
  cnpj text,
  logo_url text,
  status public.organization_status not null default 'active',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id),
  full_name text not null,
  email text not null,
  phone text,
  avatar_url text,
  role public.user_role not null default 'leitura',
  office_id uuid,
  lawyer_id uuid,
  status public.user_status not null default 'invited',
  last_access_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create unique index if not exists profiles_organization_email_uidx
  on public.profiles (organization_id, lower(email))
  where deleted_at is null;

create index if not exists profiles_organization_id_idx
  on public.profiles (organization_id)
  where deleted_at is null;

create index if not exists profiles_role_idx
  on public.profiles (role)
  where deleted_at is null;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  user_id uuid references auth.users (id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_organization_id_idx
  on public.audit_logs (organization_id, created_at desc);

create index if not exists audit_logs_entity_idx
  on public.audit_logs (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS helper functions
-- ---------------------------------------------------------------------------

create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select *
  from public.profiles
  where id = auth.uid()
    and deleted_at is null
  limit 1;
$$;

create or replace function public.current_organization_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id
  from public.profiles
  where id = auth.uid()
    and deleted_at is null
  limit 1;
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
    and deleted_at is null
  limit 1;
$$;

create or replace function public.current_user_status()
returns public.user_status
language sql
stable
security definer
set search_path = public
as $$
  select status
  from public.profiles
  where id = auth.uid()
    and deleted_at is null
  limit 1;
$$;

create or replace function public.is_internal_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role in (
        'superadmin',
        'admin_juridico',
        'gestor_juridico',
        'operador_juridico',
        'financeiro',
        'leitura'
      )
      from public.profiles
      where id = auth.uid()
        and deleted_at is null
        and status = 'active'
    ),
    false
  );
$$;

create or replace function public.is_legal_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role in ('superadmin', 'admin_juridico')
      from public.profiles
      where id = auth.uid()
        and deleted_at is null
        and status = 'active'
    ),
    false
  );
$$;

create or replace function public.is_financial_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role in ('superadmin', 'admin_juridico', 'financeiro')
      from public.profiles
      where id = auth.uid()
        and deleted_at is null
        and status = 'active'
    ),
    false
  );
$$;

create or replace function public.user_office_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select office_id
  from public.profiles
  where id = auth.uid()
    and deleted_at is null
  limit 1;
$$;

create or replace function public.can_manage_users()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_legal_admin();
$$;

-- ---------------------------------------------------------------------------
-- Handle new auth user -> profile
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_organization_id uuid;
  v_full_name text;
  v_role public.user_role;
  v_status public.user_status;
begin
  v_organization_id := nullif(new.raw_user_meta_data ->> 'organization_id', '')::uuid;
  v_full_name := coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1));
  v_role := coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'leitura');
  v_status := coalesce((new.raw_user_meta_data ->> 'status')::public.user_status, 'invited');

  if v_organization_id is null then
    return new;
  end if;

  insert into public.profiles (
    id,
    organization_id,
    full_name,
    email,
    role,
    status,
    created_by
  )
  values (
    new.id,
    v_organization_id,
    v_full_name,
    new.email,
    v_role,
    v_status,
    nullif(new.raw_user_meta_data ->> 'invited_by', '')::uuid
  )
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    email = excluded.email,
    role = excluded.role,
    status = excluded.status,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Audit helper for profile changes
-- ---------------------------------------------------------------------------

create or replace function public.audit_profile_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    insert into public.audit_logs (
      organization_id,
      user_id,
      action,
      entity_type,
      entity_id,
      old_data,
      new_data
    )
    values (
      new.organization_id,
      auth.uid(),
      case
        when old.status is distinct from new.status then 'profile.status_change'
        when old.role is distinct from new.role then 'profile.role_change'
        when old.deleted_at is null and new.deleted_at is not null then 'profile.soft_delete'
        else 'profile.update'
      end,
      'profile',
      new.id,
      to_jsonb(old),
      to_jsonb(new)
    );
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_audit_changes on public.profiles;
create trigger profiles_audit_changes
after update on public.profiles
for each row execute function public.audit_profile_changes();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists organizations_select_own on public.organizations;
create policy organizations_select_own
on public.organizations
for select
to authenticated
using (id = public.current_organization_id());

drop policy if exists organizations_update_superadmin on public.organizations;
create policy organizations_update_superadmin
on public.organizations
for update
to authenticated
using (
  id = public.current_organization_id()
  and public.current_user_role() = 'superadmin'
)
with check (
  id = public.current_organization_id()
  and public.current_user_role() = 'superadmin'
);

drop policy if exists profiles_select_org on public.profiles;
create policy profiles_select_org
on public.profiles
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    id = auth.uid()
    or public.is_legal_admin()
    or public.is_internal_user()
  )
);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
on public.profiles
for update
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and id = auth.uid()
)
with check (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and id = auth.uid()
  and role = (select role from public.profiles where id = auth.uid())
  and status = (select status from public.profiles where id = auth.uid())
);

drop policy if exists profiles_manage_admins on public.profiles;
create policy profiles_manage_admins
on public.profiles
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.can_manage_users()
)
with check (
  organization_id = public.current_organization_id()
  and public.can_manage_users()
);

drop policy if exists audit_logs_select_admins on public.audit_logs;
create policy audit_logs_select_admins
on public.audit_logs
for select
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.is_legal_admin()
);

-- Sem update/delete para usuários comuns em audit_logs
revoke update, delete on public.audit_logs from authenticated, anon;
