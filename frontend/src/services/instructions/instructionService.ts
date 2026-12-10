import { supabase } from '../../lib/supabaseClient'
import type {
  InstructionRecord,
  OrganisationOption,
  ContactOption,
  IncidentOption,
  EmployeeOption,
} from '../../types/instructions'

const missing = 'Supabase is not configured.'

export async function getInstructions(): Promise<InstructionRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('instructions')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as InstructionRecord[]
}

export async function getOrganisations(): Promise<OrganisationOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('organisations')
    .select('id,name,trading_name')
    .order('name')
  if (error) throw error
  return (data ?? []) as OrganisationOption[]
}

export async function getContacts(organisationId?: string): Promise<ContactOption[]> {
  if (!supabase) throw new Error(missing)
  let query = supabase
    .from('contacts')
    .select('id,organisation_id,first_name,last_name,email')
    .eq('is_active', true)
    .order('first_name')
  if (organisationId) query = query.eq('organisation_id', organisationId)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as ContactOption[]
}

export async function getIncidents(): Promise<IncidentOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('incidents')
    .select('id,incident_ref,incident_type')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as IncidentOption[]
}

export async function getActiveEmployees(): Promise<EmployeeOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('employees')
    .select('id,first_name,last_name,email,employment_status')
    .order('first_name')
  if (error) throw error
  return ((data ?? []) as EmployeeOption[]).filter(
    (employee) => employee.employment_status?.toLowerCase() === 'active',
  )
}

export async function getCurrentEmployee(): Promise<EmployeeOption | null> {
  if (!supabase) throw new Error(missing)
  const { data: account, error: accountError } = await supabase
    .from('user_accounts')
    .select('employee_id')
    .eq('auth_user_id', (await supabase.auth.getUser()).data.user?.id)
    .eq('is_active', true)
    .maybeSingle()
  if (accountError) throw accountError
  if (!account?.employee_id) return null

  const { data, error } = await supabase
    .from('employees')
    .select('id,first_name,last_name,email,employment_status')
    .eq('id', account.employee_id)
    .maybeSingle()
  if (error) throw error
  return (data ?? null) as EmployeeOption | null
}

export interface CreateInstructionInput {
  organisation_id: string
  contact_id: string | null
  incident_id: string | null
  instruction_type: string
  received_via: string | null
  date_received: string | null
  instruction_date: string | null
  received_by: string | null
  assigned_to: string | null
  priority: string | null
  due_date: string | null
  description: string | null
  status: string
  client_reference: string | null
  original_instruction_reference: string | null
}

export async function createInstruction(input: CreateInstructionInput): Promise<InstructionRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('instructions')
    .insert(input)
    .select('*')
    .single()
  if (error) {
    const details = 'details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''
    const hint = 'hint' in error && typeof error.hint === 'string' ? ` ${error.hint}` : ''
    throw new Error(`${error.message}${details}${hint}`)
  }
  return data as InstructionRecord
}

export interface CreateOrganisationInput {
  name: string
  trading_name: string | null
  email: string | null
  telephone: string | null
}

export async function createOrganisation(input: CreateOrganisationInput): Promise<OrganisationOption> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('organisations')
    .insert({
      name: input.name,
      trading_name: input.trading_name,
      email: input.email,
      telephone: input.telephone,
      status: 'active',
      is_active: true,
    })
    .select('id,name,trading_name')
    .single()
  if (error) {
    const details = 'details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''
    const hint = 'hint' in error && typeof error.hint === 'string' ? ` ${error.hint}` : ''
    throw new Error(`${error.message}${details}${hint}`)
  }
  return data as OrganisationOption
}
