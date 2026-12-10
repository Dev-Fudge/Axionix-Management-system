import { supabase } from '../../lib/supabaseClient'
import type { CreateIncidentInput, IncidentRecord } from '../../types/incidents'

const missing = 'Supabase is not configured.'

export async function getIncidents(): Promise<IncidentRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('incidents')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as IncidentRecord[]
}

export async function getCurrentEmployeeId(): Promise<string | null> {
  if (!supabase) throw new Error(missing)
  const { data: user } = await supabase.auth.getUser()
  if (!user.user) return null
  const { data, error } = await supabase
    .from('user_accounts')
    .select('employee_id')
    .eq('auth_user_id', user.user.id)
    .eq('is_active', true)
    .maybeSingle()
  if (error) throw error
  return data?.employee_id ?? null
}

export async function createIncident(input: CreateIncidentInput): Promise<IncidentRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('incidents')
    .insert(input)
    .select('*')
    .single()
  if (error) {
    const details = 'details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''
    throw new Error(`${error.message}${details}`)
  }
  return data as IncidentRecord
}
