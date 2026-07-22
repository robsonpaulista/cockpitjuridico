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
