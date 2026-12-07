interface AppEnv {
  readonly supabaseUrl: string
  readonly supabaseAnonKey: string
}

/**
 * Typed access to public client-side environment variables exposed by Vite.
 */
export const env: AppEnv = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
}
