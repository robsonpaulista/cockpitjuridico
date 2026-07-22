import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";
import { assertSupabaseConfig, env } from "@/lib/env";

export function createClient() {
  assertSupabaseConfig();

  return createBrowserClient<Database>(
    env.supabaseUrl,
    env.supabaseAnonKey
  );
}
