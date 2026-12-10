export interface InstructionRecord {
  id: string
  instruction_ref: string | null
  axionix_reference: string | null
  client_reference: string | null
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
  created_at: string | null
  updated_at: string | null
}

export interface OrganisationOption {
  id: string
  name: string
  trading_name: string | null
}

export interface ContactOption {
  id: string
  organisation_id: string | null
  first_name: string
  last_name: string
  email: string | null
}

export interface IncidentOption {
  id: string
  incident_ref: string
  incident_type: string
}

export interface EmployeeOption {
  id: string
  first_name: string
  last_name: string
  email: string
  employment_status: string
}
