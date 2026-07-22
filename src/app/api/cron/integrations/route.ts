import { NextResponse } from "next/server";
import { env, hasSupabaseConfig } from "@/lib/env";
import { runScheduledIntegrationSyncs } from "@/modules/integrations/services/sync-scheduler";

export async function GET(request: Request) {
  if (!hasSupabaseConfig()) {
    return NextResponse.json(
      { error: "Supabase não configurado." },
      { status: 503 }
    );
  }

  if (!env.supabaseServiceRoleKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY não configurada." },
      { status: 503 }
    );
  }

  const secret = env.cronSecret;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET não configurado." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization");
  const cronHeader = request.headers.get("x-cron-secret");
  const provided =
    cronHeader ||
    (authHeader?.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length)
      : null);

  if (provided !== secret) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const result = await runScheduledIntegrationSyncs();
    return NextResponse.json({
      ok: true,
      ...result,
      ranAt: new Date().toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Falha no sync de integrações.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
