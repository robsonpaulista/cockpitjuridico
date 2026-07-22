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
