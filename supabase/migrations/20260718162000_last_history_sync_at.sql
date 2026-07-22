-- Data da última consulta ao histórico (DataJud / atualizar históricos).
alter table public.legal_processes
  add column if not exists last_history_sync_at timestamptz;

comment on column public.legal_processes.last_history_sync_at is
  'Quando o histórico do processo foi consultado pela última vez (ex.: DataJud).';

-- Backfill: processos que já tinham movimentos de integração.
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
