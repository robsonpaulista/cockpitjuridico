import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { runProviderSync } from "@/modules/integrations/services/providers";
import { mapIntegration } from "@/modules/integrations/utils/mappers";

export async function runScheduledIntegrationSyncs(): Promise<{
  synced: number;
  failed: number;
}> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("integrations")
    .select("*")
    .eq("status", "active")
    .is("deleted_at", null)
    .limit(100);

  if (error || !data) {
    return { synced: 0, failed: 0 };
  }

  let synced = 0;
  let failed = 0;

  for (const row of data) {
    const integration = mapIntegration(row);
    const { data: run } = await admin
      .from("integration_sync_runs")
      .insert({
        organization_id: integration.organization_id,
        integration_id: integration.id,
        status: "running",
      })
      .select("id")
      .single();

    const result = await runProviderSync(integration, {
      secretsEncrypted: row.secrets_encrypted,
    });

    if (run) {
      await admin
        .from("integration_sync_runs")
        .update({
          status: result.status,
          finished_at: new Date().toISOString(),
          items_processed: result.itemsProcessed,
          message: result.message,
          metadata: result.metadata ?? {},
        })
        .eq("id", run.id);
    }

    await admin
      .from("integrations")
      .update({
        last_sync_at: new Date().toISOString(),
        last_error: result.status === "failed" ? result.message : null,
        status: result.status === "failed" ? "error" : "active",
      })
      .eq("id", integration.id);

    if (result.status === "failed") failed += 1;
    else synced += 1;
  }

  return { synced, failed };
}
