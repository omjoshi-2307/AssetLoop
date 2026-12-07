interface AppEnv {
  readonly supabaseUrl: string
  readonly supabasePublishableKey: string
}

function readPublicEnv(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * Typed access to browser-safe public environment variables exposed by Vite.
 * Never place server-side secrets (such as SUPABASE_SECRET_KEY) here.
 */
export const env: AppEnv = {
  supabaseUrl: readPublicEnv(import.meta.env.VITE_SUPABASE_URL),
  supabasePublishableKey: readPublicEnv(
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  ),
}

/**
 * Reports whether the public Supabase frontend variables are present.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabasePublishableKey)
}
