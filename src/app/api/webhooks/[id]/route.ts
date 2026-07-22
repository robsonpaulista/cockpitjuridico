import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { env, hasSupabaseConfig } from "@/lib/env";
import type { Json } from "@/types/database.types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function POST(request: Request, context: RouteContext) {
  if (!hasSupabaseConfig() || !env.supabaseServiceRoleKey) {
    return NextResponse.json(
      { error: "Integrações indisponíveis." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const signature =
    request.headers.get("x-webhook-secret") ||
    request.headers.get("x-signature") ||
    "";

  if (!signature) {
    return NextResponse.json({ error: "Secret ausente." }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: endpoint, error } = await admin
    .from("webhook_endpoints")
    .select("*")
    .eq("id", id)
    .eq("direction", "inbound")
    .eq("status", "active")
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !endpoint?.secret_hash) {
    return NextResponse.json({ error: "Webhook não encontrado." }, { status: 404 });
  }

  const providedHash = createHash("sha256").update(signature).digest("hex");
  if (!safeEqual(providedHash, endpoint.secret_hash)) {
    return NextResponse.json({ error: "Secret inválido." }, { status: 401 });
  }

  let payload: Json = null;
  try {
    payload = (await request.json()) as Json;
  } catch {
    payload = null;
  }

  const newData: Json = {
    events: endpoint.events,
    payload,
    receivedAt: new Date().toISOString(),
  };

  await admin.from("audit_logs").insert({
    organization_id: endpoint.organization_id,
    user_id: null,
    action: "webhook.inbound",
    entity_type: "webhook_endpoint",
    entity_id: endpoint.id,
    new_data: newData,
  });

  await admin
    .from("webhook_endpoints")
    .update({ last_delivery_at: new Date().toISOString() })
    .eq("id", endpoint.id);

  return NextResponse.json({
    ok: true,
    accepted: true,
    endpointId: endpoint.id,
  });
}
