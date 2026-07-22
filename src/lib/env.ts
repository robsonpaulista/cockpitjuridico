function getEnv(key: string, fallback = ""): string {
  return process.env[key] ?? fallback;
}

export const env = {
  appUrl: getEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000"),
  supabaseUrl: getEnv("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: getEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: getEnv("SUPABASE_SERVICE_ROLE_KEY"),
  cronSecret: getEnv("CRON_SECRET"),
  encryptionKey: getEnv("ENCRYPTION_KEY"),
  gmailClientId: getEnv("GMAIL_CLIENT_ID"),
  gmailClientSecret: getEnv("GMAIL_CLIENT_SECRET"),
  gmailRedirectUri: getEnv(
    "GMAIL_REDIRECT_URI",
    `${getEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000")}/api/integrations/gmail/callback`
  ),
  emailProviderApiKey: getEnv("EMAIL_PROVIDER_API_KEY"),
  emailFrom: getEnv("EMAIL_FROM"),
} as const;

export function hasSupabaseConfig(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function assertSupabaseConfig(): void {
  if (!hasSupabaseConfig()) {
    throw new Error(
      "Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no arquivo .env.local"
    );
  }
}
