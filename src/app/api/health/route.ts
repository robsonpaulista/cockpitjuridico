import { NextResponse } from "next/server";
import { hasSupabaseConfig, env } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const checks = {
    app: true,
    supabaseConfigured: hasSupabaseConfig(),
    serviceRoleConfigured: Boolean(env.supabaseServiceRoleKey),
    cronSecretConfigured: Boolean(env.cronSecret),
    encryptionConfigured: Boolean(env.encryptionKey),
  };

  const ready = checks.app && checks.supabaseConfigured;

  return NextResponse.json({
    status: ready ? "ok" : "degraded",
    ready,
    service: "legal-cockpit",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
    checks,
  });
}
