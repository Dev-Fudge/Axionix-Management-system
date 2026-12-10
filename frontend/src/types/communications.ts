export interface CommunicationRecord {
  id: string
  communication_type: string
  direction: string | null
  subject: string | null
  sender: string | null
  recipient: string | null
  organisation_id: string | null
  contact_id: string | null
  communication_date: string | null
  body: string | null
  follow_up_required: boolean | null
  follow_up_date: string | null
  follow_up_notes: string | null
  internal_note_visibility: string | null
  created_at: string | null
  updated_at: string | null
  external_message_id: string | null
  import_filename: string | null
  import_format: string | null
}

export interface CreateCommunicationInput {
  communication_type: string
  direction: string | null
  subject: string | null
  sender: string | null
  recipient: string | null
  organisation_id: string | null
  contact_id: string | null
  communication_date: string | null
  body: string | null
  follow_up_required: boolean
  follow_up_date: string | null
  follow_up_notes: string | null
  internal_note_visibility: string | null
  imported_by: string | null
  external_message_id: string | null
  import_filename: string | null
  import_format: string | null
}

export interface CommunicationOption {
  id: string
  label: string
}

export interface CommunicationLinkRecord {
  id: string
  communication_id: string
  record_type: string
  record_id: string
  link_description: string | null
  created_at: string | null
}

export interface ResolvedCommunicationLink extends CommunicationLinkRecord {
  label: string
}
