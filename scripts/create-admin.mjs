#!/usr/bin/env node
/**
 * Cria o primeiro usuário administrador no Supabase (via fetch, sem WebSocket).
 *
 * Uso:
 *   ADMIN_EMAIL=voce@empresa.com ADMIN_PASSWORD='SenhaForte123!' npm run admin:create
 */

import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error("Arquivo .env.local não encontrado.");
  }
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (!match) continue;
    const key = match[1].trim();
    const value = match[2].trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

function headers(serviceKey) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };
}

async function main() {
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME || "Administrador";
  const orgId =
    process.env.ADMIN_ORG_ID || "11111111-1111-1111-1111-111111111111";
  const role = process.env.ADMIN_ROLE || "superadmin";

  if (!url || !serviceKey) {
    throw new Error(
      "Configure NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  if (!email || !password) {
    throw new Error("Informe ADMIN_EMAIL e ADMIN_PASSWORD.");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD deve ter pelo menos 8 caracteres.");
  }

  const orgRes = await fetch(
    `${url}/rest/v1/organizations?id=eq.${orgId}&select=id,name`,
    { headers: headers(serviceKey) }
  );
  const orgText = await orgRes.text();
  if (!orgRes.ok) {
    throw new Error(
      `Falha ao ler organizations (${orgRes.status}): ${orgText}. Migrations aplicadas? URL correta?`
    );
  }

  let orgs;
  try {
    orgs = JSON.parse(orgText);
  } catch {
    throw new Error(`Resposta inválida do Supabase: ${orgText}`);
  }

  if (!Array.isArray(orgs) || orgs.length === 0) {
    throw new Error(
      `Organização ${orgId} não existe. Rode supabase/APPLY_ALL.sql no SQL Editor.`
    );
  }

  const org = orgs[0];

  const createRes = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: headers(serviceKey),
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        organization_id: orgId,
        full_name: fullName,
        role,
        status: "active",
      },
    }),
  });

  const createBody = await createRes.json().catch(() => ({}));
  if (!createRes.ok) {
    throw new Error(
      `Falha ao criar usuário (${createRes.status}): ${
        createBody.msg || createBody.message || JSON.stringify(createBody)
      }`
    );
  }

  const userId = createBody.id || createBody.user?.id;
  if (!userId) {
    throw new Error(
      `Usuário criado, mas ID não retornado: ${JSON.stringify(createBody)}`
    );
  }

  const profileRes = await fetch(`${url}/rest/v1/profiles`, {
    method: "POST",
    headers: {
      ...headers(serviceKey),
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      id: userId,
      organization_id: orgId,
      full_name: fullName,
      email,
      role,
      status: "active",
    }),
  });

  if (!profileRes.ok) {
    const profileText = await profileRes.text();
    console.warn(
      `Usuário Auth criado, mas perfil falhou (${profileRes.status}): ${profileText}`
    );
    console.warn("Atualize manualmente a tabela profiles no SQL Editor.");
  }

  console.log("Admin criado com sucesso.");
  console.log(`  email: ${email}`);
  console.log(`  role:  ${role}`);
  console.log(`  org:   ${org.name} (${org.id})`);
  console.log("Faça login em http://localhost:3000/login");
}

main().catch((error) => {
  const detail = error.cause?.code || error.cause?.message || "";
  console.error(error.message || error);
  if (detail) console.error("Detalhe:", detail);
  process.exit(1);
});
