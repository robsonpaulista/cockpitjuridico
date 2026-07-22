# Deploy — Legal Cockpit (Fase 12)

## Pré-requisitos

1. Projeto Supabase com migrations aplicadas (`supabase/migrations`)
2. Conta Vercel (ou outro host Node 22+)
3. Variáveis de ambiente preenchidas

## Variáveis obrigatórias

| Variável | Uso |
|----------|-----|
| `NEXT_PUBLIC_APP_URL` | URL pública (ex.: https://app.seudominio.com) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave anon |
| `SUPABASE_SERVICE_ROLE_KEY` | Cron, automações e webhooks |
| `CRON_SECRET` | Autenticação dos crons |
| `ENCRYPTION_KEY` | Secrets de integrações (hex 64 ou passphrase) |

Opcionais: `GMAIL_*`, `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM`.

## Supabase

```bash
# No dashboard ou CLI:
# 1. Aplicar migrations em ordem
# 2. Rodar seed (supabase/seed.sql) se necessário
# 3. Auth → Redirect URLs:
#    - {APP_URL}/login
#    - {APP_URL}/redefinir-senha
#    - {APP_URL}/convite
#    - {APP_URL}/api/integrations/gmail/callback
# 4. Storage: bucket legal-documents (criado na migration Fase 8)
```

## Vercel

1. Importar o repositório
2. Framework: Next.js (detectado automaticamente)
3. Configurar env vars
4. Deploy
5. Confirmar crons em `vercel.json`:
   - `/api/cron/notifications` — diário 11:00 UTC
   - `/api/cron/integrations` — a cada 6h

## Healthcheck

```bash
curl -s "$NEXT_PUBLIC_APP_URL/api/health" | jq
```

Esperado: HTTP 200 com `"ready": true` e `"status": "ok"` quando o Supabase estiver configurado.
Sem env, a API responde `"status": "degraded"` / `"ready": false` (app no ar, integração pendente).

## PWA

- Manifest: `/manifest.json`
- Service worker: `/sw.js`
- Offline: `/offline`
- Instalar via Chrome/Edge/Safari (Adicionar à Tela de Início)

## Checklist pós-deploy

- [ ] Login funciona
- [ ] `/api/health` retorna ok
- [ ] Cron notifications responde com Bearer `CRON_SECRET`
- [ ] Upload de documento (Storage)
- [ ] Badge de notificações no topbar
- [ ] Manifest instalável (DevTools → Application)
