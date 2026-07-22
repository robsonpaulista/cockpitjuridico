-- Corrige last_movement_at: deve refletir a movimentação mais recente,
-- não a última linha inserida (import DataJud vinha do mais novo ao mais antigo).

create or replace function public.touch_process_last_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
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

-- Recalcula processos já importados
update public.legal_processes lp
set last_movement_at = sub.max_date,
    updated_at = now()
from (
  select process_id, max(movement_date) as max_date
  from public.process_movements
  group by process_id
) sub
where lp.id = sub.process_id
  and lp.deleted_at is null
  and (
    lp.last_movement_at is distinct from sub.max_date
  );
