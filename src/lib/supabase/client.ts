import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '@/config/env'

function getRequiredSupabaseConfig(): {
  supabaseUrl: string
  supabasePublishableKey: string
} {
  const missingVariables: string[] = []

  if (!env.supabaseUrl) {
    missingVariables.push('VITE_SUPABASE_URL')
  }

  if (!env.supabasePublishableKey) {
    missingVariables.push('VITE_SUPABASE_PUBLISHABLE_KEY')
  }

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required Supabase frontend environment variable(s): ${missingVariables.join(', ')}. ` +
        'Copy .env.example to .env.local and provide your browser-safe Supabase URL and publishable key.',
    )
  }

  return {
    supabaseUrl: env.supabaseUrl,
    supabasePublishableKey: env.supabasePublishableKey,
  }
}

const { supabaseUrl, supabasePublishableKey } = getRequiredSupabaseConfig()

/**
 * Single reusable Supabase browser client initialized from public Vite environment variables.
 */
export const supabase: SupabaseClient = createClient(
  supabaseUrl,
  supabasePublishableKey,
)
