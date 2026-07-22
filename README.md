# Legal Cockpit

Plataforma multiplataforma para acompanhamento de processos jurídicos, contratos, escritórios, advogados, prazos, documentos, pagamentos e riscos.

A especificação completa está em `Legal Cockpit Documentation.pdf`.

## Stack

- Next.js (App Router) + TypeScript strict
- Tailwind CSS + shadcn/ui
- Supabase (Auth, Postgres, Storage, Realtime)
- PWA / Vercel

## Início rápido

```bash
cp .env.example .env.local
# Preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY

npm install
npm run dev
```

O servidor escuta em `0.0.0.0:3000` (acessível na rede local). No próprio Mac:
`http://localhost:3000`. Em outro dispositivo da mesma rede: `http://SEU_IP:3000`
(descubra o IP com `ipconfig getifaddr en0`).

No Supabase Auth, inclua também essa URL em **Site URL** / **Redirect URLs**
se for autenticar a partir de outro aparelho.

## Scripts

```bash
npm run lint
npm run typecheck
npm run test          # unit (Vitest)
npm run build
npm run check         # lint + typecheck + test + build
npm run test:e2e      # smoke Playwright (requer build prévio)
npm run check:full    # check + e2e
```

## Deploy

Guia completo em [`DEPLOY.md`](./DEPLOY.md).

Healthcheck: `GET /api/health`

## PWA

- Manifest: `/manifest.json`
- Service worker: `/sw.js`
- Página offline: `/offline`

## Fases

1. Base do projeto
2. Autenticação e usuários
3. Escritórios e advogados
4. Processos
5. Agenda e prazos
6. Contratos
7. Financeiro
8. Documentos
9. Dashboard e relatórios
10. Notificações e automações
11. Integrações
12. PWA, testes e deploy
