import { supabase } from '../../lib/supabaseClient'
import type { DocumentLinkOption, DocumentLinkRecord, DocumentRecord, ResolvedDocumentLink, UploadDocumentLinkInput } from '../../types/documents'

const missing = 'Supabase is not configured.'

export async function getDocuments(): Promise<DocumentRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('documents').select('*').is('archived_at', null).order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as DocumentRecord[]
}

export async function getDocumentLinks(documentId: string): Promise<DocumentLinkRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from('document_links').select('*').eq('document_id', documentId).order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as DocumentLinkRecord[]
}

export async function getResolvedDocumentLinks(documentIds: string[]): Promise<Record<string, ResolvedDocumentLink[]>> {
  if (!supabase) throw new Error(missing)
  const client = supabase
  if (documentIds.length === 0) return {}

  const { data: linkRows, error } = await client
    .from('document_links')
    .select('*')
    .in('document_id', documentIds)
    .order('created_at', { ascending: false })
  if (error) throw error

  const links = (linkRows ?? []) as DocumentLinkRecord[]
  const labels = new Map<string, string>()

  const resolve = async (recordType: string, table: string, select: string, buildLabel: (row: Record<string, unknown>) => string) => {
    const ids = [...new Set(links.filter((link) => link.record_type.toLowerCase() === recordType).map((link) => link.record_id))]
    if (ids.length === 0) return
    const { data, error: lookupError } = await client.from(table).select(select).in('id', ids)
    if (lookupError) return
    for (const row of ((data ?? []) as unknown as Record<string, unknown>[])) {
      const id = String(row.id)
      labels.set(`${recordType}:${id}`, buildLabel(row))
    }
  }

  await resolve('instruction', 'instructions', 'id,instruction_ref,axionix_reference', (row) => String(row.instruction_ref ?? row.axionix_reference ?? row.id))
  await resolve('incident', 'incidents', 'id,incident_ref', (row) => String(row.incident_ref ?? row.id))
  await resolve('survey', 'survey_assignments', 'id,survey_ref', (row) => String(row.survey_ref ?? row.id))
  await resolve('survey_assignment', 'survey_assignments', 'id,survey_ref', (row) => String(row.survey_ref ?? row.id))
  await resolve('recovery', 'recovery_assignments', 'id,recovery_ref', (row) => String(row.recovery_ref ?? row.id))
  await resolve('recovery_assignment', 'recovery_assignments', 'id,recovery_ref', (row) => String(row.recovery_ref ?? row.id))
  await resolve('organisation', 'organisations', 'id,name,trading_name', (row) => String(row.trading_name ?? row.name ?? row.id))
  await resolve('client', 'organisations', 'id,name,trading_name', (row) => String(row.trading_name ?? row.name ?? row.id))
  await resolve('contact', 'contacts', 'id,first_name,last_name', (row) => `${String(row.first_name ?? '')} ${String(row.last_name ?? '')}`.trim() || String(row.id))
  await resolve('task', 'tasks', 'id,task_ref,title', (row) => String(row.task_ref ?? row.title ?? row.id))
  await resolve('communication', 'communications', 'id,subject', (row) => String(row.subject ?? row.id))
  await resolve('invoice', 'invoices', 'id,invoice_number', (row) => String(row.invoice_number ?? row.id))

  const result: Record<string, ResolvedDocumentLink[]> = {}
  for (const link of links) {
    const type = link.record_type.toLowerCase()
    const label = labels.get(`${type}:${link.record_id}`) ?? String(link.record_id)
    const resolved: ResolvedDocumentLink = { ...link, label }
    result[link.document_id] = [...(result[link.document_id] ?? []), resolved]
  }
  return result
}

export interface UploadDocumentInput {
  file: File
  title: string
  description: string | null
  category: string | null
  originalDocumentDate: string | null
  isRestricted: boolean
}

export async function uploadDocument(input: UploadDocumentInput): Promise<DocumentRecord> {
  if (!supabase) throw new Error(missing)

  const bucket = (import.meta.env.VITE_SUPABASE_DOCUMENTS_BUCKET as string | undefined)?.trim() || 'documents'
  const extension = input.file.name.includes('.') ? input.file.name.split('.').pop()?.toLowerCase() ?? null : null
  const uniqueId = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const storagePath = `${new Date().getFullYear()}/${uniqueId}${extension ? `.${extension}` : ''}`

  const { data: auth } = await supabase.auth.getUser()
  let uploadedBy: string | null = null
  if (auth.user) {
    const { data: account } = await supabase
      .from('user_accounts')
      .select('employee_id')
      .eq('auth_user_id', auth.user.id)
      .eq('is_active', true)
      .maybeSingle()
    uploadedBy = account?.employee_id ?? null
  }

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, input.file, { cacheControl: '3600', upsert: false, contentType: input.file.type || undefined })
  if (uploadError) throw new Error(uploadError.message)

  const { data, error } = await supabase
    .from('documents')
    .insert({
      original_filename: input.file.name,
      storage_bucket: bucket,
      storage_path: storagePath,
      file_extension: extension,
      mime_type: input.file.type || null,
      file_size: input.file.size,
      category: input.category,
      original_document_date: input.originalDocumentDate,
      uploaded_by: uploadedBy,
      document_title: input.title,
      description: input.description,
      is_restricted: input.isRestricted,
    })
    .select('*')
    .single()

  if (error) {
    await supabase.storage.from(bucket).remove([storagePath])
    throw new Error(error.message + ('details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''))
  }

  return data as DocumentRecord
}

export async function getDocumentLinkOptions(recordType: string): Promise<DocumentLinkOption[]> {
  if (!supabase) throw new Error(missing)

  const definitions: Record<string, { table: string; select: string; label: (row: Record<string, unknown>) => string }> = {
    instruction: { table: 'instructions', select: 'id,instruction_ref,axionix_reference', label: (row) => String(row.instruction_ref ?? row.axionix_reference ?? row.id) },
    incident: { table: 'incidents', select: 'id,incident_ref', label: (row) => String(row.incident_ref ?? row.id) },
    survey: { table: 'survey_assignments', select: 'id,survey_ref', label: (row) => String(row.survey_ref ?? row.id) },
    recovery: { table: 'recovery_assignments', select: 'id,recovery_ref', label: (row) => String(row.recovery_ref ?? row.id) },
    organisation: { table: 'organisations', select: 'id,name,trading_name', label: (row) => String(row.trading_name ?? row.name ?? row.id) },
    contact: { table: 'contacts', select: 'id,first_name,last_name', label: (row) => `${String(row.first_name ?? '')} ${String(row.last_name ?? '')}`.trim() || String(row.id) },
    task: { table: 'tasks', select: 'id,task_ref,title', label: (row) => String(row.task_ref ?? row.title ?? row.id) },
  }

  const definition = definitions[recordType]
  if (!definition) return []

  const { data, error } = await supabase.from(definition.table).select(definition.select).order('created_at', { ascending: false })
  if (error) throw error

  return ((data ?? []) as unknown as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    label: definition.label(row),
  }))
}

export async function createDocumentLink(input: UploadDocumentLinkInput): Promise<void> {
  if (!supabase) throw new Error(missing)
  const { error } = await supabase.from('document_links').insert({
    document_id: input.documentId,
    record_type: input.recordType,
    record_id: input.recordId,
    link_description: input.description,
  })
  if (error) throw new Error(error.message + ('details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''))
}
