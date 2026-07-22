-- Legal Cockpit — aplicar TUDO no SQL Editor do Supabase (uma vez)
-- Ordem: migrations fases 2–11 + bootstrap da organização


-- =====================================================================
-- FILE: supabase/migrations/20260717120000_phase2_auth_profiles.sql
-- =====================================================================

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


-- =====================================================================
-- FILE: supabase/migrations/20260717130000_phase3_offices_lawyers.sql
-- =====================================================================

-- Fase 3: escritórios e advogados

do $$ begin
  create type public.entity_status as enum ('active', 'inactive');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.lawyer_type as enum ('interno', 'externo');
exception when duplicate_object then null;
end $$;

create table if not exists public.offices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  legal_name text not null,
  trade_name text,
  cnpj text,
  email text,
  phone text,
  whatsapp text,
  website text,
  address text,
  city text,
  state text,
  zip_code text,
  contact_name text,
  areas text[] not null default '{}',
  status public.entity_status not null default 'active',
  relationship_started_at date,
  internal_manager_id uuid references public.profiles (id),
  bank_data jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create unique index if not exists offices_org_cnpj_uidx
  on public.offices (organization_id, cnpj)
  where deleted_at is null and cnpj is not null and cnpj <> '';

create index if not exists offices_organization_id_idx
  on public.offices (organization_id)
  where deleted_at is null;

create index if not exists offices_status_idx
  on public.offices (status)
  where deleted_at is null;

create table if not exists public.lawyers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  office_id uuid references public.offices (id),
  profile_id uuid references public.profiles (id),
  full_name text not null,
  email text,
  phone text,
  whatsapp text,
  oab_number text,
  oab_state text,
  lawyer_type public.lawyer_type not null default 'externo',
  areas text[] not null default '{}',
  status public.entity_status not null default 'active',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create unique index if not exists lawyers_org_oab_uidx
  on public.lawyers (organization_id, oab_number, oab_state)
  where deleted_at is null
    and oab_number is not null
    and oab_number <> ''
    and oab_state is not null
    and oab_state <> '';

create index if not exists lawyers_organization_id_idx
  on public.lawyers (organization_id)
  where deleted_at is null;

create index if not exists lawyers_office_id_idx
  on public.lawyers (office_id)
  where deleted_at is null;

-- FK office_id / lawyer_id em profiles (criadas após as tabelas)
do $$ begin
  alter table public.profiles
    add constraint profiles_office_id_fkey
    foreign key (office_id) references public.offices (id);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.profiles
    add constraint profiles_lawyer_id_fkey
    foreign key (lawyer_id) references public.lawyers (id);
exception when duplicate_object then null;
end $$;

drop trigger if exists offices_set_updated_at on public.offices;
create trigger offices_set_updated_at
before update on public.offices
for each row execute function public.set_updated_at();

drop trigger if exists lawyers_set_updated_at on public.lawyers;
create trigger lawyers_set_updated_at
before update on public.lawyers
for each row execute function public.set_updated_at();

-- RLS
alter table public.offices enable row level security;
alter table public.lawyers enable row level security;

drop policy if exists offices_select on public.offices;
create policy offices_select
on public.offices
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    public.is_internal_user()
    or (
      public.current_user_role() in ('escritorio_externo', 'advogado_externo')
      and id = public.user_office_id()
    )
  )
);

drop policy if exists offices_insert on public.offices;
create policy offices_insert
on public.offices
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.is_legal_admin()
);

drop policy if exists offices_update on public.offices;
create policy offices_update
on public.offices
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.is_legal_admin()
)
with check (
  organization_id = public.current_organization_id()
  and public.is_legal_admin()
);

drop policy if exists lawyers_select on public.lawyers;
create policy lawyers_select
on public.lawyers
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    public.is_internal_user()
    or (
      public.current_user_role() in ('escritorio_externo', 'advogado_externo')
      and office_id = public.user_office_id()
    )
  )
);

drop policy if exists lawyers_insert on public.lawyers;
create policy lawyers_insert
on public.lawyers
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and (
    public.is_legal_admin()
    or public.current_user_role() = 'gestor_juridico'
  )
);

drop policy if exists lawyers_update on public.lawyers;
create policy lawyers_update
on public.lawyers
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and (
    public.is_legal_admin()
    or public.current_user_role() = 'gestor_juridico'
    or (
      public.current_user_role() = 'escritorio_externo'
      and office_id = public.user_office_id()
    )
  )
)
with check (
  organization_id = public.current_organization_id()
  and (
    public.is_legal_admin()
    or public.current_user_role() = 'gestor_juridico'
    or (
      public.current_user_role() = 'escritorio_externo'
      and office_id = public.user_office_id()
    )
  )
);


-- =====================================================================
-- FILE: supabase/migrations/20260717140000_phase4_processes.sql
-- =====================================================================

-- Fase 4: processos, partes e movimentações

do $$ begin
  create type public.process_status as enum (
    'novo',
    'em_analise',
    'ativo',
    'aguardando_documentos',
    'aguardando_decisao',
    'em_recurso',
    'suspenso',
    'acordo',
    'encerrado_favoravel',
    'encerrado_desfavoravel',
    'arquivado'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.process_priority as enum ('baixa', 'normal', 'alta', 'critica');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.risk_level as enum ('baixo', 'medio', 'alto', 'critico');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.loss_probability as enum ('remota', 'possivel', 'provavel', 'definida');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.confidentiality_level as enum ('normal', 'confidencial', 'restrito');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.party_type as enum (
    'autor',
    'reu',
    'interessado',
    'terceiro',
    'representante',
    'testemunha',
    'orgao_publico'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.person_type as enum ('fisica', 'juridica');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.movement_source as enum (
    'manual',
    'email',
    'integracao',
    'importacao',
    'sistema'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.visibility_level as enum (
    'interno',
    'juridico',
    'financeiro',
    'escritorio',
    'restrito'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.legal_processes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  process_number text,
  normalized_process_number text,
  internal_code text,
  title text not null,
  description text,
  process_type text,
  legal_area text,
  process_class text,
  subject text,
  court text,
  court_level text,
  jurisdiction text,
  court_division text,
  state text,
  distribution_date date,
  received_at date,
  status public.process_status not null default 'novo',
  current_stage text,
  priority public.process_priority not null default 'normal',
  confidentiality public.confidentiality_level not null default 'normal',
  risk_level public.risk_level not null default 'baixo',
  loss_probability public.loss_probability,
  outcome text,
  claim_value numeric(18, 2),
  estimated_loss numeric(18, 2),
  provision_value numeric(18, 2),
  recovered_value numeric(18, 2),
  last_movement_at timestamptz,
  last_history_sync_at timestamptz,
  next_deadline_at timestamptz,
  internal_responsible_id uuid references public.profiles (id),
  office_id uuid references public.offices (id),
  lawyer_id uuid references public.lawyers (id),
  cost_center text,
  requesting_department text,
  notes text,
  closed_at timestamptz,
  closure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create unique index if not exists legal_processes_org_normalized_uidx
  on public.legal_processes (organization_id, normalized_process_number)
  where deleted_at is null
    and normalized_process_number is not null
    and normalized_process_number <> '';

create index if not exists legal_processes_organization_id_idx
  on public.legal_processes (organization_id)
  where deleted_at is null;

create index if not exists legal_processes_status_idx
  on public.legal_processes (status)
  where deleted_at is null;

create index if not exists legal_processes_office_id_idx
  on public.legal_processes (office_id)
  where deleted_at is null;

create index if not exists legal_processes_lawyer_id_idx
  on public.legal_processes (lawyer_id)
  where deleted_at is null;

create index if not exists legal_processes_internal_responsible_id_idx
  on public.legal_processes (internal_responsible_id)
  where deleted_at is null;

create index if not exists legal_processes_next_deadline_at_idx
  on public.legal_processes (next_deadline_at)
  where deleted_at is null;

create table if not exists public.process_parties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  process_id uuid not null references public.legal_processes (id),
  party_type public.party_type not null,
  person_type public.person_type not null default 'juridica',
  name text not null,
  cpf_cnpj text,
  email text,
  phone text,
  representative_name text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create index if not exists process_parties_process_id_idx
  on public.process_parties (process_id)
  where deleted_at is null;

create table if not exists public.process_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  process_id uuid not null references public.legal_processes (id),
  movement_date timestamptz not null default now(),
  title text not null,
  description text,
  movement_type text,
  source public.movement_source not null default 'manual',
  external_id text,
  is_relevant boolean not null default false,
  creates_deadline boolean not null default false,
  visibility public.visibility_level not null default 'juridico',
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists process_movements_process_date_idx
  on public.process_movements (process_id, movement_date desc)
  where deleted_at is null;

create unique index if not exists process_movements_external_uidx
  on public.process_movements (organization_id, external_id)
  where deleted_at is null
    and external_id is not null
    and external_id <> '';

drop trigger if exists legal_processes_set_updated_at on public.legal_processes;
create trigger legal_processes_set_updated_at
before update on public.legal_processes
for each row execute function public.set_updated_at();

drop trigger if exists process_parties_set_updated_at on public.process_parties;
create trigger process_parties_set_updated_at
before update on public.process_parties
for each row execute function public.set_updated_at();

drop trigger if exists process_movements_set_updated_at on public.process_movements;
create trigger process_movements_set_updated_at
before update on public.process_movements
for each row execute function public.set_updated_at();

create or replace function public.touch_process_last_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.legal_processes
  set last_movement_at = greatest(
        coalesce(last_movement_at, '-infinity'::timestamptz),
        coalesce(new.movement_date, now())
      ),
      updated_at = now()
  where id = new.process_id;
  return new;
end;
$$;

drop trigger if exists process_movements_touch_process on public.process_movements;
create trigger process_movements_touch_process
after insert on public.process_movements
for each row execute function public.touch_process_last_movement();

-- RLS
alter table public.legal_processes enable row level security;
alter table public.process_parties enable row level security;
alter table public.process_movements enable row level security;

drop policy if exists legal_processes_select on public.legal_processes;
create policy legal_processes_select
on public.legal_processes
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    public.is_internal_user()
    or (
      public.current_user_role() = 'escritorio_externo'
      and office_id = public.user_office_id()
    )
    or (
      public.current_user_role() = 'advogado_externo'
      and (
        lawyer_id = (select lawyer_id from public.profiles where id = auth.uid())
        or office_id = public.user_office_id()
      )
    )
  )
);

drop policy if exists legal_processes_insert on public.legal_processes;
create policy legal_processes_insert
on public.legal_processes
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico'
  )
);

drop policy if exists legal_processes_update on public.legal_processes;
create policy legal_processes_update
on public.legal_processes
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and deleted_at is null
  and (
    public.current_user_role() in (
      'superadmin',
      'admin_juridico',
      'gestor_juridico'
    )
    or (
      public.current_user_role() = 'operador_juridico'
      and internal_responsible_id = auth.uid()
    )
  )
)
with check (
  organization_id = public.current_organization_id()
);

drop policy if exists process_parties_select on public.process_parties;
create policy process_parties_select
on public.process_parties
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and exists (
    select 1
    from public.legal_processes p
    where p.id = process_id
      and p.deleted_at is null
  )
);

drop policy if exists process_parties_write on public.process_parties;
create policy process_parties_write
on public.process_parties
for all
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'escritorio_externo',
    'advogado_externo'
  )
)
with check (
  organization_id = public.current_organization_id()
);

drop policy if exists process_movements_select on public.process_movements;
create policy process_movements_select
on public.process_movements
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and exists (
    select 1
    from public.legal_processes p
    where p.id = process_id
      and p.deleted_at is null
  )
);

drop policy if exists process_movements_insert on public.process_movements;
create policy process_movements_insert
on public.process_movements
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'escritorio_externo',
    'advogado_externo'
  )
);


-- =====================================================================
-- FILE: supabase/migrations/20260717150000_phase5_legal_events.sql
-- =====================================================================

-- Fase 5: agenda e prazos (legal_events)

do $$ begin
  create type public.event_type as enum (
    'prazo_processual',
    'prazo_interno',
    'audiencia',
    'reuniao',
    'pericia',
    'sessao',
    'sustentacao',
    'entrega_documento',
    'pagamento',
    'vencimento_contrato',
    'renovacao_contrato',
    'outro'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.event_status as enum (
    'pendente',
    'em_andamento',
    'concluido',
    'cancelado',
    'vencido'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.legal_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  process_id uuid references public.legal_processes (id),
  contract_id uuid,
  title text not null,
  description text,
  event_type public.event_type not null default 'prazo_interno',
  start_at timestamptz not null,
  end_at timestamptz,
  all_day boolean not null default false,
  priority public.process_priority not null default 'normal',
  status public.event_status not null default 'pendente',
  internal_responsible_id uuid references public.profiles (id),
  office_id uuid references public.offices (id),
  lawyer_id uuid references public.lawyers (id),
  location text,
  meeting_url text,
  reminder_settings jsonb not null default '[]'::jsonb,
  completed_at timestamptz,
  completion_notes text,
  completed_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create index if not exists legal_events_organization_id_idx
  on public.legal_events (organization_id)
  where deleted_at is null;

create index if not exists legal_events_start_at_idx
  on public.legal_events (start_at)
  where deleted_at is null;

create index if not exists legal_events_status_idx
  on public.legal_events (status)
  where deleted_at is null;

create index if not exists legal_events_process_id_idx
  on public.legal_events (process_id)
  where deleted_at is null;

create index if not exists legal_events_responsible_idx
  on public.legal_events (internal_responsible_id)
  where deleted_at is null;

create index if not exists legal_events_office_id_idx
  on public.legal_events (office_id)
  where deleted_at is null;

drop trigger if exists legal_events_set_updated_at on public.legal_events;
create trigger legal_events_set_updated_at
before update on public.legal_events
for each row execute function public.set_updated_at();

-- Marca como vencido se passou da data e ainda está pendente/em andamento
create or replace function public.mark_overdue_events()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  update public.legal_events
  set status = 'vencido',
      updated_at = now()
  where deleted_at is null
    and status in ('pendente', 'em_andamento')
    and start_at < now();

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

-- Atualiza next_deadline_at do processo ao criar/alterar prazo
create or replace function public.sync_process_next_deadline()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  next_deadline timestamptz;
begin
  if new.process_id is null and (tg_op = 'DELETE' or old.process_id is null) then
    return coalesce(new, old);
  end if;

  select min(e.start_at)
  into next_deadline
  from public.legal_events e
  where e.process_id = coalesce(new.process_id, old.process_id)
    and e.deleted_at is null
    and e.status in ('pendente', 'em_andamento', 'vencido');

  update public.legal_processes
  set next_deadline_at = next_deadline,
      updated_at = now()
  where id = coalesce(new.process_id, old.process_id);

  return coalesce(new, old);
end;
$$;

drop trigger if exists legal_events_sync_deadline on public.legal_events;
create trigger legal_events_sync_deadline
after insert or update or delete on public.legal_events
for each row execute function public.sync_process_next_deadline();

-- Auditoria de alteração de data
create or replace function public.audit_event_date_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and old.start_at is distinct from new.start_at then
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
      'event.date_change',
      'legal_event',
      new.id,
      jsonb_build_object('start_at', old.start_at, 'end_at', old.end_at),
      jsonb_build_object('start_at', new.start_at, 'end_at', new.end_at)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists legal_events_audit_dates on public.legal_events;
create trigger legal_events_audit_dates
after update on public.legal_events
for each row execute function public.audit_event_date_changes();

alter table public.legal_events enable row level security;

drop policy if exists legal_events_select on public.legal_events;
create policy legal_events_select
on public.legal_events
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    public.is_internal_user()
    or (
      public.current_user_role() = 'escritorio_externo'
      and office_id = public.user_office_id()
    )
    or (
      public.current_user_role() = 'advogado_externo'
      and (
        lawyer_id = (select lawyer_id from public.profiles where id = auth.uid())
        or office_id = public.user_office_id()
        or internal_responsible_id = auth.uid()
      )
    )
  )
);

drop policy if exists legal_events_insert on public.legal_events;
create policy legal_events_insert
on public.legal_events
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'escritorio_externo'
  )
);

drop policy if exists legal_events_update on public.legal_events;
create policy legal_events_update
on public.legal_events
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and deleted_at is null
  and (
    public.current_user_role() in (
      'superadmin',
      'admin_juridico',
      'gestor_juridico',
      'operador_juridico'
    )
    or (
      public.current_user_role() = 'escritorio_externo'
      and office_id = public.user_office_id()
    )
  )
)
with check (
  organization_id = public.current_organization_id()
);


-- =====================================================================
-- FILE: supabase/migrations/20260717160000_phase6_contracts.sql
-- =====================================================================

-- Fase 6: contratos, aditivos, obrigações e vínculo com processos

do $$ begin
  create type public.contract_status as enum (
    'rascunho',
    'em_aprovacao',
    'ativo',
    'suspenso',
    'proximo_vencimento',
    'encerrado',
    'rescindido',
    'cancelado'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.fee_model as enum (
    'valor_fixo',
    'mensalidade',
    'por_hora',
    'por_processo',
    'por_atividade',
    'percentual_exito',
    'hibrido'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.contract_type as enum (
    'escritorio',
    'advogado_individual',
    'consultoria',
    'assessoria_mensal',
    'atuacao_por_processo',
    'atuacao_por_projeto',
    'exito',
    'hibrido',
    'convenio',
    'outro'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.amendment_type as enum (
    'prazo',
    'valor',
    'escopo',
    'remuneracao',
    'responsaveis',
    'rescisao',
    'outro'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.obligation_status as enum (
    'pendente',
    'em_andamento',
    'concluida',
    'cancelada'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  contract_number text not null,
  title text not null,
  contract_type public.contract_type not null default 'escritorio',
  office_id uuid references public.offices (id),
  lawyer_id uuid references public.lawyers (id),
  object text,
  scope text,
  legal_area text,
  signed_at date,
  starts_at date,
  ends_at date,
  notice_period_days integer,
  auto_renew boolean not null default false,
  decision_deadline date,
  status public.contract_status not null default 'rascunho',
  fee_model public.fee_model not null default 'mensalidade',
  fixed_value numeric(18, 2),
  monthly_value numeric(18, 2),
  hourly_value numeric(18, 2),
  success_fee_percentage numeric(8, 4),
  financial_limit numeric(18, 2),
  estimated_total_value numeric(18, 2),
  adjustment_index text,
  adjustment_base_date date,
  billing_frequency text,
  cost_center text,
  contract_manager_id uuid references public.profiles (id),
  legal_responsible_id uuid references public.profiles (id),
  sla text,
  obligations text,
  payment_terms text,
  billing_data text,
  relevant_clauses text,
  confidentiality public.confidentiality_level not null default 'normal',
  notes text,
  closed_at timestamptz,
  closure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create unique index if not exists contracts_org_number_uidx
  on public.contracts (organization_id, contract_number)
  where deleted_at is null;

create index if not exists contracts_organization_id_idx
  on public.contracts (organization_id)
  where deleted_at is null;

create index if not exists contracts_status_idx
  on public.contracts (status)
  where deleted_at is null;

create index if not exists contracts_ends_at_idx
  on public.contracts (ends_at)
  where deleted_at is null;

create index if not exists contracts_office_id_idx
  on public.contracts (office_id)
  where deleted_at is null;

create table if not exists public.process_contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  process_id uuid not null references public.legal_processes (id),
  contract_id uuid not null references public.contracts (id),
  starts_at date,
  ends_at date,
  notes text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  unique (process_id, contract_id)
);

create index if not exists process_contracts_process_id_idx
  on public.process_contracts (process_id);

create index if not exists process_contracts_contract_id_idx
  on public.process_contracts (contract_id);

create table if not exists public.contract_amendments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  contract_id uuid not null references public.contracts (id),
  amendment_number text not null,
  amendment_type public.amendment_type not null default 'outro',
  description text not null,
  signed_at date,
  effective_at date,
  new_end_date date,
  value_change numeric(18, 2),
  new_success_fee_percentage numeric(8, 4),
  new_scope text,
  document_id uuid,
  status text not null default 'ativo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create unique index if not exists contract_amendments_number_uidx
  on public.contract_amendments (contract_id, amendment_number)
  where deleted_at is null;

create table if not exists public.contract_obligations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  contract_id uuid not null references public.contracts (id),
  title text not null,
  description text,
  responsible_id uuid references public.profiles (id),
  due_at date,
  recurrence text,
  status public.obligation_status not null default 'pendente',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create index if not exists contract_obligations_contract_id_idx
  on public.contract_obligations (contract_id)
  where deleted_at is null;

-- FK contract_id em legal_events
do $$ begin
  alter table public.legal_events
    add constraint legal_events_contract_id_fkey
    foreign key (contract_id) references public.contracts (id);
exception when duplicate_object then null;
end $$;

drop trigger if exists contracts_set_updated_at on public.contracts;
create trigger contracts_set_updated_at
before update on public.contracts
for each row execute function public.set_updated_at();

drop trigger if exists contract_amendments_set_updated_at on public.contract_amendments;
create trigger contract_amendments_set_updated_at
before update on public.contract_amendments
for each row execute function public.set_updated_at();

drop trigger if exists contract_obligations_set_updated_at on public.contract_obligations;
create trigger contract_obligations_set_updated_at
before update on public.contract_obligations
for each row execute function public.set_updated_at();

-- Auditoria de alteração de valor
create or replace function public.audit_contract_value_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and (
    old.fixed_value is distinct from new.fixed_value
    or old.monthly_value is distinct from new.monthly_value
    or old.hourly_value is distinct from new.hourly_value
    or old.success_fee_percentage is distinct from new.success_fee_percentage
    or old.estimated_total_value is distinct from new.estimated_total_value
  ) then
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
      'contract.value_change',
      'contract',
      new.id,
      jsonb_build_object(
        'fixed_value', old.fixed_value,
        'monthly_value', old.monthly_value,
        'hourly_value', old.hourly_value,
        'success_fee_percentage', old.success_fee_percentage,
        'estimated_total_value', old.estimated_total_value
      ),
      jsonb_build_object(
        'fixed_value', new.fixed_value,
        'monthly_value', new.monthly_value,
        'hourly_value', new.hourly_value,
        'success_fee_percentage', new.success_fee_percentage,
        'estimated_total_value', new.estimated_total_value
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists contracts_audit_values on public.contracts;
create trigger contracts_audit_values
after update on public.contracts
for each row execute function public.audit_contract_value_changes();

-- Marca contratos próximos do vencimento (30 dias)
create or replace function public.mark_expiring_contracts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  update public.contracts
  set status = 'proximo_vencimento',
      updated_at = now()
  where deleted_at is null
    and status = 'ativo'
    and ends_at is not null
    and ends_at <= (current_date + interval '30 days')
    and ends_at >= current_date;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

-- RLS
alter table public.contracts enable row level security;
alter table public.process_contracts enable row level security;
alter table public.contract_amendments enable row level security;
alter table public.contract_obligations enable row level security;

drop policy if exists contracts_select on public.contracts;
create policy contracts_select
on public.contracts
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    public.is_internal_user()
    or (
      public.current_user_role() in ('escritorio_externo', 'advogado_externo')
      and office_id = public.user_office_id()
    )
  )
);

drop policy if exists contracts_insert on public.contracts;
create policy contracts_insert
on public.contracts
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico'
  )
  and legal_responsible_id is not null
);

drop policy if exists contracts_update on public.contracts;
create policy contracts_update
on public.contracts
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and deleted_at is null
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico'
  )
)
with check (
  organization_id = public.current_organization_id()
  and legal_responsible_id is not null
);

drop policy if exists process_contracts_select on public.process_contracts;
create policy process_contracts_select
on public.process_contracts
for select
to authenticated
using (organization_id = public.current_organization_id());

drop policy if exists process_contracts_write on public.process_contracts;
create policy process_contracts_write
on public.process_contracts
for all
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico'
  )
)
with check (
  organization_id = public.current_organization_id()
);

drop policy if exists contract_amendments_select on public.contract_amendments;
create policy contract_amendments_select
on public.contract_amendments
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
);

drop policy if exists contract_amendments_write on public.contract_amendments;
create policy contract_amendments_write
on public.contract_amendments
for all
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico'
  )
)
with check (
  organization_id = public.current_organization_id()
);

drop policy if exists contract_obligations_select on public.contract_obligations;
create policy contract_obligations_select
on public.contract_obligations
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
);

drop policy if exists contract_obligations_write on public.contract_obligations;
create policy contract_obligations_write
on public.contract_obligations
for all
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico'
  )
)
with check (
  organization_id = public.current_organization_id()
);


-- =====================================================================
-- FILE: supabase/migrations/20260717170000_phase7_financial.sql
-- =====================================================================

-- Fase 7: financeiro jurídico

do $$ begin
  create type public.financial_entry_type as enum (
    'parcela_contratual',
    'mensalidade',
    'honorario_fixo',
    'honorario_exito',
    'custas',
    'despesa_processual',
    'reembolso',
    'provisao',
    'contingencia',
    'recuperacao',
    'outro'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.financial_entry_status as enum (
    'previsto',
    'aguardando_documento',
    'aguardando_aprovacao',
    'aprovado',
    'pago',
    'vencido',
    'cancelado'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  contract_id uuid references public.contracts (id),
  process_id uuid references public.legal_processes (id),
  office_id uuid references public.offices (id),
  lawyer_id uuid references public.lawyers (id),
  entry_type public.financial_entry_type not null default 'despesa_processual',
  competence date,
  due_at date not null,
  amount numeric(18, 2) not null,
  status public.financial_entry_status not null default 'previsto',
  invoice_number text,
  document_id uuid,
  paid_at date,
  payment_method text,
  cost_center text,
  notes text,
  approved_by uuid references public.profiles (id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create index if not exists financial_entries_organization_id_idx
  on public.financial_entries (organization_id)
  where deleted_at is null;

create index if not exists financial_entries_status_idx
  on public.financial_entries (status)
  where deleted_at is null;

create index if not exists financial_entries_due_at_idx
  on public.financial_entries (due_at)
  where deleted_at is null;

create index if not exists financial_entries_contract_id_idx
  on public.financial_entries (contract_id)
  where deleted_at is null;

create index if not exists financial_entries_process_id_idx
  on public.financial_entries (process_id)
  where deleted_at is null;

create index if not exists financial_entries_office_id_idx
  on public.financial_entries (office_id)
  where deleted_at is null;

drop trigger if exists financial_entries_set_updated_at on public.financial_entries;
create trigger financial_entries_set_updated_at
before update on public.financial_entries
for each row execute function public.set_updated_at();

-- Marca pagamentos vencidos
create or replace function public.mark_overdue_financial_entries()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_count integer;
begin
  update public.financial_entries
  set status = 'vencido',
      updated_at = now()
  where deleted_at is null
    and status in (
      'previsto',
      'aguardando_documento',
      'aguardando_aprovacao',
      'aprovado'
    )
    and due_at < current_date;

  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;

-- Auditoria financeira
create or replace function public.audit_financial_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and (
    old.amount is distinct from new.amount
    or old.status is distinct from new.status
    or old.paid_at is distinct from new.paid_at
  ) then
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
        when old.status is distinct from new.status and new.status = 'pago'
          then 'financial.payment'
        when old.amount is distinct from new.amount
          then 'financial.amount_change'
        else 'financial.status_change'
      end,
      'financial_entry',
      new.id,
      jsonb_build_object(
        'amount', old.amount,
        'status', old.status,
        'paid_at', old.paid_at
      ),
      jsonb_build_object(
        'amount', new.amount,
        'status', new.status,
        'paid_at', new.paid_at
      )
    );
  end if;
  return new;
end;
$$;

drop trigger if exists financial_entries_audit on public.financial_entries;
create trigger financial_entries_audit
after update on public.financial_entries
for each row execute function public.audit_financial_changes();

alter table public.financial_entries enable row level security;

drop policy if exists financial_entries_select on public.financial_entries;
create policy financial_entries_select
on public.financial_entries
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    public.is_financial_user()
    or public.current_user_role() in (
      'superadmin',
      'admin_juridico',
      'gestor_juridico'
    )
  )
);

drop policy if exists financial_entries_insert on public.financial_entries;
create policy financial_entries_insert
on public.financial_entries
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'financeiro'
  )
);

drop policy if exists financial_entries_update on public.financial_entries;
create policy financial_entries_update
on public.financial_entries
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and deleted_at is null
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'financeiro'
  )
)
with check (
  organization_id = public.current_organization_id()
);


-- =====================================================================
-- FILE: supabase/migrations/20260717180000_phase8_documents.sql
-- =====================================================================

-- Fase 8: documentos e Storage privado

do $$ begin
  create type public.document_category as enum (
    'peticao',
    'contrato',
    'aditivo',
    'procuracao',
    'sentenca',
    'acordao',
    'despacho',
    'comprovante',
    'nota_fiscal',
    'parecer',
    'correspondencia',
    'outro'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.document_visibility as enum (
    'interno',
    'compartilhado',
    'restrito'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  title text not null,
  description text,
  category public.document_category not null default 'outro',
  visibility public.document_visibility not null default 'interno',
  file_name text not null,
  file_path text not null,
  mime_type text not null,
  file_size bigint not null default 0,
  checksum text,
  version integer not null default 1,
  process_id uuid references public.legal_processes (id),
  contract_id uuid references public.contracts (id),
  event_id uuid references public.legal_events (id),
  financial_entry_id uuid references public.financial_entries (id),
  office_id uuid references public.offices (id),
  tags text[] not null default '{}',
  uploaded_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz,
  constraint documents_file_path_unique unique (organization_id, file_path)
);

create index if not exists documents_organization_id_idx
  on public.documents (organization_id)
  where deleted_at is null;

create index if not exists documents_process_id_idx
  on public.documents (process_id)
  where deleted_at is null;

create index if not exists documents_contract_id_idx
  on public.documents (contract_id)
  where deleted_at is null;

create index if not exists documents_category_idx
  on public.documents (category)
  where deleted_at is null;

create index if not exists documents_created_at_idx
  on public.documents (created_at desc)
  where deleted_at is null;

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
before update on public.documents
for each row execute function public.set_updated_at();

-- FKs pendentes de fases anteriores
do $$ begin
  alter table public.financial_entries
    add constraint financial_entries_document_id_fkey
    foreign key (document_id) references public.documents (id);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.contract_amendments
    add constraint contract_amendments_document_id_fkey
    foreign key (document_id) references public.documents (id);
exception when duplicate_object then null;
end $$;

-- Auditoria de documentos
create or replace function public.audit_document_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_logs (
      organization_id, user_id, action, entity_type, entity_id, new_data
    )
    values (
      new.organization_id,
      auth.uid(),
      'document.upload',
      'document',
      new.id,
      jsonb_build_object(
        'title', new.title,
        'file_name', new.file_name,
        'category', new.category,
        'process_id', new.process_id,
        'contract_id', new.contract_id
      )
    );
    return new;
  end if;

  if tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null then
    insert into public.audit_logs (
      organization_id, user_id, action, entity_type, entity_id, old_data
    )
    values (
      new.organization_id,
      auth.uid(),
      'document.delete',
      'document',
      new.id,
      jsonb_build_object(
        'title', old.title,
        'file_name', old.file_name,
        'file_path', old.file_path
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists documents_audit on public.documents;
create trigger documents_audit
after insert or update on public.documents
for each row execute function public.audit_document_changes();

-- Storage bucket privado
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'legal-documents',
  'legal-documents',
  false,
  26214400,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/plain'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Caminho: {organization_id}/...
create or replace function public.storage_organization_id(object_name text)
returns uuid
language sql
immutable
as $$
  select nullif(split_part(object_name, '/', 1), '')::uuid;
$$;

alter table public.documents enable row level security;

drop policy if exists documents_select on public.documents;
create policy documents_select
on public.documents
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and (
    public.is_internal_user()
    or (
      public.current_user_role() in ('escritorio_externo', 'advogado_externo')
      and visibility = 'compartilhado'
      and (
        office_id is null
        or office_id = public.user_office_id()
      )
    )
  )
);

drop policy if exists documents_insert on public.documents;
create policy documents_insert
on public.documents
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'financeiro'
  )
);

drop policy if exists documents_update on public.documents;
create policy documents_update
on public.documents
for update
to authenticated
using (
  organization_id = public.current_organization_id()
  and deleted_at is null
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'financeiro'
  )
)
with check (
  organization_id = public.current_organization_id()
);

-- Storage RLS
drop policy if exists legal_documents_select on storage.objects;
create policy legal_documents_select
on storage.objects
for select
to authenticated
using (
  bucket_id = 'legal-documents'
  and public.storage_organization_id(name) = public.current_organization_id()
  and (
    public.is_internal_user()
    or public.current_user_role() in ('escritorio_externo', 'advogado_externo')
  )
);

drop policy if exists legal_documents_insert on storage.objects;
create policy legal_documents_insert
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'legal-documents'
  and public.storage_organization_id(name) = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'financeiro'
  )
);

drop policy if exists legal_documents_update on storage.objects;
create policy legal_documents_update
on storage.objects
for update
to authenticated
using (
  bucket_id = 'legal-documents'
  and public.storage_organization_id(name) = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico',
    'operador_juridico',
    'financeiro'
  )
)
with check (
  bucket_id = 'legal-documents'
  and public.storage_organization_id(name) = public.current_organization_id()
);

drop policy if exists legal_documents_delete on storage.objects;
create policy legal_documents_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'legal-documents'
  and public.storage_organization_id(name) = public.current_organization_id()
  and public.current_user_role() in (
    'superadmin',
    'admin_juridico',
    'gestor_juridico'
  )
);


-- =====================================================================
-- FILE: supabase/migrations/20260717190000_phase10_notifications.sql
-- =====================================================================

-- Fase 10: notificações e automações

do $$ begin
  create type public.notification_type as enum (
    'prazo_vencido',
    'prazo_proximo',
    'contrato_vencendo',
    'pagamento_vencido',
    'documento_novo',
    'sistema'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  user_id uuid not null references public.profiles (id),
  notification_type public.notification_type not null default 'sistema',
  title text not null,
  body text,
  href text,
  entity_type text,
  entity_id uuid,
  dedupe_key text not null,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists notifications_user_dedupe_uidx
  on public.notifications (user_id, dedupe_key);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

create index if not exists notifications_organization_id_idx
  on public.notifications (organization_id);

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  organization_id uuid not null references public.organizations (id),
  in_app_enabled boolean not null default true,
  email_enabled boolean not null default false,
  prazo_vencido boolean not null default true,
  prazo_proximo boolean not null default true,
  contrato_vencendo boolean not null default true,
  pagamento_vencido boolean not null default true,
  documento_novo boolean not null default true,
  sistema boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists notification_preferences_set_updated_at
  on public.notification_preferences;
create trigger notification_preferences_set_updated_at
before update on public.notification_preferences
for each row execute function public.set_updated_at();

-- Preferências padrão ao criar perfil
create or replace function public.ensure_notification_preferences()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notification_preferences (user_id, organization_id)
  values (new.id, new.organization_id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists profiles_ensure_notification_preferences on public.profiles;
create trigger profiles_ensure_notification_preferences
after insert on public.profiles
for each row execute function public.ensure_notification_preferences();

-- Backfill preferências existentes
insert into public.notification_preferences (user_id, organization_id)
select id, organization_id
from public.profiles
where deleted_at is null
on conflict (user_id) do nothing;

alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
on public.notifications
for select
to authenticated
using (
  user_id = auth.uid()
  and organization_id = public.current_organization_id()
);

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own
on public.notifications
for update
to authenticated
using (
  user_id = auth.uid()
  and organization_id = public.current_organization_id()
)
with check (
  user_id = auth.uid()
  and organization_id = public.current_organization_id()
);

-- Inserts via service_role / security definer nas automações
drop policy if exists notifications_insert_service on public.notifications;
create policy notifications_insert_service
on public.notifications
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.is_legal_admin()
);

drop policy if exists notification_preferences_select_own
  on public.notification_preferences;
create policy notification_preferences_select_own
on public.notification_preferences
for select
to authenticated
using (
  user_id = auth.uid()
  and organization_id = public.current_organization_id()
);

drop policy if exists notification_preferences_upsert_own
  on public.notification_preferences;
create policy notification_preferences_upsert_own
on public.notification_preferences
for all
to authenticated
using (
  user_id = auth.uid()
  and organization_id = public.current_organization_id()
)
with check (
  user_id = auth.uid()
  and organization_id = public.current_organization_id()
);


-- =====================================================================
-- FILE: supabase/migrations/20260717200000_phase11_integrations.sql
-- =====================================================================

-- Fase 11: integrações, sync e webhooks

do $$ begin
  create type public.integration_provider as enum (
    'gmail',
    'email_api',
    'datajud',
    'webhook'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.integration_status as enum (
    'disabled',
    'pending',
    'active',
    'error'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.sync_run_status as enum (
    'running',
    'success',
    'partial',
    'failed'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.webhook_direction as enum (
    'inbound',
    'outbound'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  provider public.integration_provider not null,
  display_name text not null,
  status public.integration_status not null default 'disabled',
  config jsonb not null default '{}'::jsonb,
  secrets_encrypted text,
  last_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz,
  constraint integrations_org_provider_uidx unique (organization_id, provider)
);

create index if not exists integrations_organization_id_idx
  on public.integrations (organization_id)
  where deleted_at is null;

create table if not exists public.integration_sync_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  integration_id uuid not null references public.integrations (id),
  status public.sync_run_status not null default 'running',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  items_processed integer not null default 0,
  message text,
  metadata jsonb not null default '{}'::jsonb,
  triggered_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index if not exists integration_sync_runs_integration_id_idx
  on public.integration_sync_runs (integration_id, started_at desc);

create table if not exists public.webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id),
  name text not null,
  direction public.webhook_direction not null default 'inbound',
  target_url text,
  secret_hash text,
  events text[] not null default '{}',
  status public.integration_status not null default 'active',
  last_delivery_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  deleted_at timestamptz
);

create index if not exists webhook_endpoints_organization_id_idx
  on public.webhook_endpoints (organization_id)
  where deleted_at is null;

drop trigger if exists integrations_set_updated_at on public.integrations;
create trigger integrations_set_updated_at
before update on public.integrations
for each row execute function public.set_updated_at();

drop trigger if exists webhook_endpoints_set_updated_at on public.webhook_endpoints;
create trigger webhook_endpoints_set_updated_at
before update on public.webhook_endpoints
for each row execute function public.set_updated_at();

-- Auditoria de mudanças de status
create or replace function public.audit_integration_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and (
    old.status is distinct from new.status
    or old.secrets_encrypted is distinct from new.secrets_encrypted
  ) then
    insert into public.audit_logs (
      organization_id, user_id, action, entity_type, entity_id, old_data, new_data
    )
    values (
      new.organization_id,
      auth.uid(),
      case
        when old.secrets_encrypted is distinct from new.secrets_encrypted
          then 'integration.secrets_updated'
        else 'integration.status_change'
      end,
      'integration',
      new.id,
      jsonb_build_object('status', old.status, 'provider', old.provider),
      jsonb_build_object('status', new.status, 'provider', new.provider)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists integrations_audit on public.integrations;
create trigger integrations_audit
after update on public.integrations
for each row execute function public.audit_integration_changes();

alter table public.integrations enable row level security;
alter table public.integration_sync_runs enable row level security;
alter table public.webhook_endpoints enable row level security;

drop policy if exists integrations_select_admins on public.integrations;
create policy integrations_select_admins
on public.integrations
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and public.current_user_role() in ('superadmin', 'admin_juridico')
);

drop policy if exists integrations_write_superadmin on public.integrations;
create policy integrations_write_superadmin
on public.integrations
for all
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_user_role() = 'superadmin'
)
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() = 'superadmin'
);

drop policy if exists integration_sync_runs_select on public.integration_sync_runs;
create policy integration_sync_runs_select
on public.integration_sync_runs
for select
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_user_role() in ('superadmin', 'admin_juridico')
);

drop policy if exists integration_sync_runs_write_superadmin
  on public.integration_sync_runs;
create policy integration_sync_runs_write_superadmin
on public.integration_sync_runs
for insert
to authenticated
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() = 'superadmin'
);

drop policy if exists webhook_endpoints_select on public.webhook_endpoints;
create policy webhook_endpoints_select
on public.webhook_endpoints
for select
to authenticated
using (
  deleted_at is null
  and organization_id = public.current_organization_id()
  and public.current_user_role() in ('superadmin', 'admin_juridico')
);

drop policy if exists webhook_endpoints_write_superadmin
  on public.webhook_endpoints;
create policy webhook_endpoints_write_superadmin
on public.webhook_endpoints
for all
to authenticated
using (
  organization_id = public.current_organization_id()
  and public.current_user_role() = 'superadmin'
)
with check (
  organization_id = public.current_organization_id()
  and public.current_user_role() = 'superadmin'
);


-- =====================================================================
-- FILE: supabase/bootstrap-org.sql
-- =====================================================================

-- Bootstrap: organização + usuário admin
--
-- 1) Cole este SQL no Supabase → SQL Editor (após aplicar as migrations).
-- 2) Depois crie o usuário em Authentication → Users (passos abaixo no README do script).

insert into public.organizations (id, name, legal_name, status, settings)
values (
  '11111111-1111-1111-1111-111111111111',
  'Organização Demo',
  'Organização Demo LTDA',
  'active',
  '{"timezone":"America/Sao_Paulo","locale":"pt-BR"}'::jsonb
)
on conflict (id) do update
set
  name = excluded.name,
  legal_name = excluded.legal_name,
  updated_at = now();

-- =====================================================================
-- FILE: supabase/migrations/20260718160000_fix_last_movement_at.sql
-- =====================================================================

create or replace function public.touch_process_last_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.legal_processes
  set last_movement_at = greatest(
        coalesce(last_movement_at, '-infinity'::timestamptz),
        coalesce(new.movement_date, now())
      ),
      updated_at = now()
  where id = new.process_id;
  return new;
end;
$$;

update public.legal_processes lp
set last_movement_at = sub.max_date,
    updated_at = now()
from (
  select process_id, max(movement_date) as max_date
  from public.process_movements
  group by process_id
) sub
where lp.id = sub.process_id
  and lp.deleted_at is null
  and (
    lp.last_movement_at is distinct from sub.max_date
  );

-- =====================================================================
-- FILE: supabase/migrations/20260718161000_exclude_system_from_last_movement.sql
-- =====================================================================

create or replace function public.touch_process_last_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.source = 'sistema' then
    return new;
  end if;

  update public.legal_processes
  set last_movement_at = greatest(
        coalesce(last_movement_at, '-infinity'::timestamptz),
        coalesce(new.movement_date, now())
      ),
      updated_at = now()
  where id = new.process_id;
  return new;
end;
$$;

update public.legal_processes lp
set last_movement_at = sub.max_date,
    updated_at = now()
from (
  select process_id, max(movement_date) as max_date
  from public.process_movements
  where source is distinct from 'sistema'
  group by process_id
) sub
where lp.id = sub.process_id
  and lp.deleted_at is null;

update public.legal_processes lp
set last_movement_at = null,
    updated_at = now()
where lp.deleted_at is null
  and not exists (
    select 1
    from public.process_movements pm
    where pm.process_id = lp.id
      and pm.source is distinct from 'sistema'
  );

-- =====================================================================
-- FILE: supabase/migrations/20260718162000_last_history_sync_at.sql
-- =====================================================================

alter table public.legal_processes
  add column if not exists last_history_sync_at timestamptz;

comment on column public.legal_processes.last_history_sync_at is
  'Quando o histórico do processo foi consultado pela última vez (ex.: DataJud).';

update public.legal_processes lp
set last_history_sync_at = sub.max_created,
    updated_at = now()
from (
  select process_id, max(created_at) as max_created
  from public.process_movements
  where source = 'integracao'
  group by process_id
) sub
where lp.id = sub.process_id
  and lp.deleted_at is null
  and lp.last_history_sync_at is null;
