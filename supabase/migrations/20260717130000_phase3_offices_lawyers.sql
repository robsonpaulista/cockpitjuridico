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
