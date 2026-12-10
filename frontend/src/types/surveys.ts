export interface SurveyRecord {
  id: string
  survey_ref: string | null
  instruction_id: string
  incident_id: string
  survey_type: string
  assigned_to: string | null
  appointment_date: string | null
  inspection_date: string | null
  inspection_location: string | null
  due_date: string | null
  instructions: string | null
  status: string
  priority: string | null
  survey_description: string | null
  created_at: string | null
  updated_at: string | null
}

export interface SurveyInstructionOption {
  id: string
  instruction_ref: string | null
  axionix_reference: string | null
  incident_id: string | null
  instruction_type: string
}

export interface SurveyIncidentOption {
  id: string
  incident_ref: string
  incident_type: string
}

export interface SurveyEmployeeOption {
  id: string
  first_name: string
  last_name: string
  employment_status: string
}

export interface CreateSurveyInput {
  instruction_id: string
  incident_id: string
  survey_type: string
  assigned_to: string | null
  appointment_date: string | null
  inspection_location: string | null
  due_date: string | null
  instructions: string | null
  status: string
  priority: string | null
  survey_description: string | null
}
