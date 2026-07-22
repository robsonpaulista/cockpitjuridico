-- Bootstrap: organização + usuário admin
--
-- 1) Cole este SQL no Supabase → SQL Editor (após aplicar as migrations).
-- 2) Depois crie o usuário em Authentication → Users (passos abaixo no README do script).

insert into public.organizations (id, name, legal_name, status, settings)
values (
  '11111111-1111-1111-1111-111111111111',
  'Organização Demo',
  'Organização Demo LTDA',
  'active',
  '{"timezone":"America/Sao_Paulo","locale":"pt-BR"}'::jsonb
)
on conflict (id) do update
set
  name = excluded.name,
  legal_name = excluded.legal_name,
  updated_at = now();
