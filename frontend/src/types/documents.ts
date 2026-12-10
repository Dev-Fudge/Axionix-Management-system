export interface DocumentRecord {
  id: string
  document_ref: string | null
  document_title: string | null
  original_filename: string
  storage_bucket: string
  storage_path: string
  file_extension: string | null
  mime_type: string | null
  file_size: number | null
  category: string | null
  original_document_date: string | null
  document_status: string | null
  current_version: number | null
  is_restricted: boolean | null
  created_at: string | null
  archived_at: string | null
}

export interface DocumentLinkRecord {
  id: string
  document_id: string
  record_type: string
  record_id: string
  link_description: string | null
  created_at: string | null
}

export interface ResolvedDocumentLink extends DocumentLinkRecord {
  label: string
}

export interface DocumentLinkOption {
  id: string
  label: string
}

export interface UploadDocumentLinkInput {
  documentId: string
  recordType: string
  recordId: string
  description: string | null
}
