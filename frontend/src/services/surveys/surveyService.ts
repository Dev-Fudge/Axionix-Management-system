import { supabase } from '../../lib/supabaseClient'
import type {
  CreateSurveyInput,
  SurveyEmployeeOption,
  SurveyIncidentOption,
  SurveyInstructionOption,
  SurveyRecord,
} from '../../types/surveys'

const missing = 'Supabase is not configured.'

export async function getSurveys(): Promise<SurveyRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('survey_assignments')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as SurveyRecord[]
}

export async function getSurveyInstructions(): Promise<SurveyInstructionOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('instructions')
    .select('id,instruction_ref,axionix_reference,incident_id,instruction_type')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as SurveyInstructionOption[]
}

export async function getSurveyIncidents(): Promise<SurveyIncidentOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('incidents')
    .select('id,incident_ref,incident_type')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as SurveyIncidentOption[]
}

export async function getSurveyEmployees(): Promise<SurveyEmployeeOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('employees')
    .select('id,first_name,last_name,employment_status')
    .order('first_name')
  if (error) throw error
  return ((data ?? []) as SurveyEmployeeOption[]).filter(
    (employee) => employee.employment_status?.toLowerCase() === 'active',
  )
}

export async function getSurveyCurrentEmployee(): Promise<string | null> {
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

export async function createSurvey(input: CreateSurveyInput): Promise<SurveyRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('survey_assignments')
    .insert(input)
    .select('*')
    .single()
  if (error) {
    const details = 'details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''
    throw new Error(`${error.message}${details}`)
  }
  return data as SurveyRecord
}
