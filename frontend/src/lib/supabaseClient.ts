import { createClient, SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim()

let projectUrl: string | null = null

if (url) {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      projectUrl = parsed.origin
    }
  } catch {
    projectUrl = null
  }
}

export const isSupabaseConfigured = Boolean(projectUrl && key)

export const supabase: SupabaseClient | null =
  isSupabaseConfigured && projectUrl && key ? createClient(projectUrl, key) : null
