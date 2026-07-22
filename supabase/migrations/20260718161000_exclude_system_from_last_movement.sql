-- Última movimentação = só andamentos reais (não eventos internos da ferramenta).

create or replace function public.touch_process_last_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Ignora registros de sistema (ex.: "Processo importado", "Processo criado")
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

-- Recalcula a partir do histórico real (exclui source = sistema)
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

-- Processos que só têm eventos de sistema ficam sem última movimentação judicial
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
