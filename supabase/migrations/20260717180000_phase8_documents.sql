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
