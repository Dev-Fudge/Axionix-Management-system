export interface IncidentRecord {
  id: string
  incident_ref: string | null
  incident_type: string
  incident_subtype: string | null
  incident_date: string | null
  reported_date: string | null
  location: string | null
  province: string | null
  country: string | null
  description: string | null
  estimated_loss: number | null
  status: string
  created_by: string | null
  created_at: string | null
  updated_at: string | null
  incident_time: string | null
  city: string | null
  street_address: string | null
  estimated_loss_currency: string | null
  investigation_summary: string | null
}

export interface CreateIncidentInput {
  incident_type: string
  incident_subtype: string | null
  incident_date: string | null
  reported_date: string | null
  incident_time: string | null
  location: string | null
  street_address: string | null
  city: string | null
  province: string | null
  country: string | null
  description: string | null
  estimated_loss: number | null
  estimated_loss_currency: string | null
  status: string
  created_by: string | null
}
