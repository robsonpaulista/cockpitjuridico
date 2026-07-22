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
  set last_movement_at = coalesce(new.movement_date, now()),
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
