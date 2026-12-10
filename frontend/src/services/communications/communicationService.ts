import { supabase } from '../../lib/supabaseClient'
import type { CommunicationLinkRecord, CommunicationOption, CommunicationRecord, CreateCommunicationInput, ResolvedCommunicationLink } from '../../types/communications'

const missing = 'Supabase is not configured.'

export async function getCommunications(): Promise<CommunicationRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('communications').select('*').order('communication_date', { ascending: false })
  if (error) throw error
  return (data ?? []) as CommunicationRecord[]
}

export async function getCommunicationOrganisations(): Promise<CommunicationOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('organisations').select('id,name,trading_name').order('name')
  if (error) throw error
  return (data ?? []).map((row) => ({ id: row.id, label: row.trading_name ?? row.name }))
}

export async function getCommunicationContacts(organisationId?: string): Promise<CommunicationOption[]> {
  if (!supabase) throw new Error(missing)
  let query = supabase.from('contacts').select('id,organisation_id,first_name,last_name').eq('is_active', true).order('first_name')
  if (organisationId) query = query.eq('organisation_id', organisationId)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []).map((row) => ({ id: row.id, label: `${row.first_name} ${row.last_name}`.trim() }))
}

export async function getCommunicationLinkOptions(recordType: string): Promise<CommunicationOption[]> {
  if (!supabase) throw new Error(missing)
  const definitions: Record<string, { table: string; select: string; label: (row: Record<string, unknown>) => string }> = {
    instruction: { table: 'instructions', select: 'id,instruction_ref,axionix_reference', label: (row) => String(row.instruction_ref ?? row.axionix_reference ?? row.id) },
    incident: { table: 'incidents', select: 'id,incident_ref', label: (row) => String(row.incident_ref ?? row.id) },
    survey: { table: 'survey_assignments', select: 'id,survey_ref', label: (row) => String(row.survey_ref ?? row.id) },
    recovery: { table: 'recovery_assignments', select: 'id,recovery_ref', label: (row) => String(row.recovery_ref ?? row.id) },
  }
  const definition = definitions[recordType]
  if (!definition) return []
  const { data, error } = await supabase.from(definition.table).select(definition.select).order('created_at', { ascending: false })
  if (error) throw error
  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({ id: String(row.id), label: definition.label(row) }))
}

export async function getCommunicationCurrentEmployee(): Promise<string | null> {
  if (!supabase) throw new Error(missing)
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return null
  const { data, error } = await supabase.from('user_accounts').select('employee_id').eq('auth_user_id', auth.user.id).eq('is_active', true).maybeSingle()
  if (error) throw error
  return data?.employee_id ?? null
}

export async function createCommunication(input: CreateCommunicationInput): Promise<CommunicationRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('communications').insert(input).select('*').single()
  if (error) throw new Error(error.message + ('details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''))
  return data as CommunicationRecord
}

export async function createCommunicationLink(communicationId: string, recordType: string, recordId: string, description: string | null): Promise<void> {
  if (!supabase) throw new Error(missing)
  const { error } = await supabase.from('communication_links').insert({
    communication_id: communicationId,
    record_type: recordType,
    record_id: recordId,
    link_description: description,
  })
  if (error) throw new Error(error.message + ('details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''))
}

export async function getResolvedCommunicationLinks(communicationIds: string[]): Promise<Record<string, ResolvedCommunicationLink[]>> {
  if (!supabase) throw new Error(missing)
  const client = supabase
  if (communicationIds.length === 0) return {}

  const { data: linkRows, error } = await client
    .from('communication_links')
    .select('*')
    .in('communication_id', communicationIds)
    .order('created_at', { ascending: false })
  if (error) throw error

  const links = (linkRows ?? []) as CommunicationLinkRecord[]
  const labels = new Map<string, string>()

  const resolve = async (recordType: string, table: string, select: string, buildLabel: (row: Record<string, unknown>) => string) => {
    const ids = [...new Set(links.filter((link) => link.record_type.toLowerCase() === recordType).map((link) => link.record_id))]
    if (ids.length === 0) return
    const { data, error: lookupError } = await client.from(table).select(select).in('id', ids)
    if (lookupError) return
    for (const row of ((data ?? []) as unknown as Record<string, unknown>[])) {
      labels.set(`${recordType}:${String(row.id)}`, buildLabel(row))
    }
  }

  await resolve('instruction', 'instructions', 'id,instruction_ref,axionix_reference', (row) => String(row.instruction_ref ?? row.axionix_reference ?? row.id))
  await resolve('incident', 'incidents', 'id,incident_ref', (row) => String(row.incident_ref ?? row.id))
  await resolve('survey', 'survey_assignments', 'id,survey_ref', (row) => String(row.survey_ref ?? row.id))
  await resolve('recovery', 'recovery_assignments', 'id,recovery_ref', (row) => String(row.recovery_ref ?? row.id))

  const result: Record<string, ResolvedCommunicationLink[]> = {}
  for (const link of links) {
    const type = link.record_type.toLowerCase()
    result[link.communication_id] = [...(result[link.communication_id] ?? []), {
      ...link,
      label: labels.get(`${type}:${link.record_id}`) ?? link.record_id,
    }]
  }
  return result
}
