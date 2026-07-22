-- Seed de desenvolvimento — NÃO usar em produção com credenciais reais.
--
-- Fluxo recomendado após aplicar as migrations:
-- 1. Rodar este seed (cria organização, escritório e advogados demo).
-- 2. Criar usuários no Auth com raw_user_meta_data contendo organization_id.

insert into public.organizations (id, name, legal_name, cnpj, status, settings)
values (
  '11111111-1111-1111-1111-111111111111',
  'Organização Demo',
  'Organização Demo LTDA',
  '00000000000191',
  'active',
  '{"timezone":"America/Sao_Paulo","locale":"pt-BR"}'::jsonb
)
on conflict (id) do update
set
  name = excluded.name,
  legal_name = excluded.legal_name,
  updated_at = now();

insert into public.offices (
  id,
  organization_id,
  legal_name,
  trade_name,
  cnpj,
  email,
  city,
  state,
  areas,
  status
)
values (
  '22222222-2222-2222-2222-222222222221',
  '11111111-1111-1111-1111-111111111111',
  'Silva & Associados Advogados LTDA',
  'Silva & Associados',
  '11222333000181',
  'contato@silva.demo',
  'São Paulo',
  'SP',
  array['Cível', 'Trabalhista'],
  'active'
)
on conflict (id) do update
set legal_name = excluded.legal_name, updated_at = now();

insert into public.lawyers (
  id,
  organization_id,
  office_id,
  full_name,
  email,
  oab_number,
  oab_state,
  lawyer_type,
  areas,
  status
)
values
(
  '33333333-3333-3333-3333-333333333331',
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222221',
  'Ana Silva',
  'ana@silva.demo',
  '123456',
  'SP',
  'externo',
  array['Cível'],
  'active'
),
(
  '33333333-3333-3333-3333-333333333332',
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222221',
  'Bruno Costa',
  'bruno@silva.demo',
  '654321',
  'SP',
  'externo',
  array['Trabalhista'],
  'active'
)
on conflict (id) do update
set full_name = excluded.full_name, updated_at = now();
