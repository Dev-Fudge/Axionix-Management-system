import { supabase } from '../../lib/supabaseClient'
import type { ContactRecord, CreateContactInput, CreateOrganisationInput, OrganisationRecord } from '../../types/clients'

const missing = 'Supabase is not configured.'

export async function getOrganisations(): Promise<OrganisationRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('organisations').select('*').order('name')
  if (error) throw error
  return (data ?? []) as OrganisationRecord[]
}

export async function getContacts(): Promise<ContactRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('contacts').select('*').order('first_name')
  if (error) throw error
  return (data ?? []) as ContactRecord[]
}

export async function createOrganisation(input: CreateOrganisationInput): Promise<OrganisationRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('organisations').insert(input).select('*').single()
  if (error) throw new Error(error.message + ('details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''))
  return data as OrganisationRecord
}

export async function createContact(input: CreateContactInput): Promise<ContactRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('contacts').insert(input).select('*').single()
  if (error) throw new Error(error.message + ('details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''))
  return data as ContactRecord
}
