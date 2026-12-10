import { supabase } from '../../lib/supabaseClient'
import type { CreateRecoveryInput, RecoveryOption, RecoveryRecord } from '../../types/recoveries'

const missing = 'Supabase is not configured.'

export async function getRecoveries(): Promise<RecoveryRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('recovery_assignments').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as RecoveryRecord[]
}

export async function getRecoveryInstructions(): Promise<RecoveryOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('instructions').select('id,instruction_ref,axionix_reference,incident_id').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((item) => ({ id: item.id, reference: item.instruction_ref ?? item.axionix_reference ?? item.id }))
}

export async function getRecoveryInstructionIncidents(): Promise<Record<string, string | null>> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('instructions').select('id,incident_id')
  if (error) throw error
  return Object.fromEntries((data ?? []).map((item) => [item.id, item.incident_id]))
}

export async function getRecoveryIncidents(): Promise<RecoveryOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('incidents').select('id,incident_ref').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((item) => ({ id: item.id, reference: item.incident_ref }))
}

export async function getRecoveryEmployees(): Promise<Array<{ id: string; first_name: string; last_name: string; employment_status: string }>> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('employees').select('id,first_name,last_name,employment_status').order('first_name')
  if (error) throw error
  return ((data ?? []) as Array<{ id: string; first_name: string; last_name: string; employment_status: string }>).filter((item) => item.employment_status?.toLowerCase() === 'active')
}

export async function getRecoveryCurrentEmployee(): Promise<string | null> {
  if (!supabase) throw new Error(missing)
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return null
  const { data, error } = await supabase.from('user_accounts').select('employee_id').eq('auth_user_id', auth.user.id).eq('is_active', true).maybeSingle()
  if (error) throw error
  return data?.employee_id ?? null
}

export async function createRecovery(input: CreateRecoveryInput): Promise<RecoveryRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('recovery_assignments').insert(input).select('*').single()
  if (error) {
    const details = 'details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''
    throw new Error(`${error.message}${details}`)
  }
  return data as RecoveryRecord
}
