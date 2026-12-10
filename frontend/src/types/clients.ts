export interface OrganisationRecord {
  id: string
  organisation_ref: string | null
  name: string
  trading_name: string | null
  registration_number: string | null
  vat_number: string | null
  email: string | null
  telephone: string | null
  physical_address: string | null
  postal_address: string | null
  province: string | null
  country: string | null
  status: string
  is_active: boolean | null
  notes: string | null
  created_at: string | null
  updated_at: string | null
}

export interface ContactRecord {
  id: string
  organisation_id: string | null
  first_name: string
  last_name: string
  job_title: string | null
  department: string | null
  email: string | null
  telephone: string | null
  mobile: string | null
  preferred_contact_method: string | null
  is_primary: boolean | null
  is_active: boolean | null
  notes: string | null
  created_at: string | null
}

export interface CreateOrganisationInput {
  name: string
  trading_name: string | null
  registration_number: string | null
  vat_number: string | null
  email: string | null
  telephone: string | null
  physical_address: string | null
  province: string | null
  country: string | null
  status: string
  is_active: boolean
  notes: string | null
}

export interface CreateContactInput {
  organisation_id: string
  first_name: string
  last_name: string
  job_title: string | null
  department: string | null
  email: string | null
  telephone: string | null
  mobile: string | null
  preferred_contact_method: string | null
  is_primary: boolean
  is_active: boolean
  notes: string | null
}
