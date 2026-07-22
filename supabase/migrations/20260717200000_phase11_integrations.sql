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
