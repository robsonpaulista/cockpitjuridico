# Auth redirect URLs (configure no Supabase Dashboard)
# Site URL: http://localhost:3000
# Redirect URLs:
#   http://localhost:3000/login
#   http://localhost:3000/redefinir-senha
#   http://localhost:3000/convite
#   http://localhost:3000/dashboard
#
# Storage (Fase 8):
#   Bucket privado `legal-documents` criado pela migration
#   Caminho dos arquivos: {organization_id}/{ano}/{uuid}-{arquivo}
#
# Cron (Fase 10/11):
#   GET /api/cron/notifications  — diário 11:00 UTC
#   GET /api/cron/integrations   — a cada 6h
#   Header: Authorization: Bearer <CRON_SECRET>
#   ou x-cron-secret: <CRON_SECRET>
#   Requer SUPABASE_SERVICE_ROLE_KEY
#
# Integrações (Fase 11):
#   ENCRYPTION_KEY — criptografa secrets (AES-256-GCM)
#   GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REDIRECT_URI
#   Webhook inbound: POST /api/webhooks/{id} + header x-webhook-secret
#
# PWA / Deploy (Fase 12):
#   Ver DEPLOY.md
#   Health: GET /api/health
#   SW: /sw.js · offline: /offline
