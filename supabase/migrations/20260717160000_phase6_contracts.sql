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
