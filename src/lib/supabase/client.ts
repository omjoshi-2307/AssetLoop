import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '@/config/env'

/**
 * Reports whether public Supabase client environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey)
}

/**
 * Shared Supabase browser client placeholder.
 * Remains null until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are provided.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(env.supabaseUrl, env.supabaseAnonKey)
  : null
