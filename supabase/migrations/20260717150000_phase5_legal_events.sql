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
