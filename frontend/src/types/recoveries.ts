export interface RecoveryRecord {
  id: string
  recovery_ref: string | null
  instruction_id: string
  incident_id: string
  assigned_to: string | null
  priority: string | null
  estimated_loss: number | null
  potential_recovery_amount: number | null
  demand_amount: number | null
  amount_received: number | null
  status: string
  date_received: string | null
  due_date: string | null
  investigation_summary: string | null
  currency: string | null
  created_at: string | null
}

export interface RecoveryOption {
  id: string
  reference: string
}

export interface CreateRecoveryInput {
  instruction_id: string
  incident_id: string
  assigned_to: string | null
  priority: string | null
  estimated_loss: number | null
  potential_recovery_amount: number | null
  demand_amount: number | null
  amount_received: number | null
  status?: string
  date_received: string | null
  due_date: string | null
  investigation_summary: string | null
  currency: string | null
}
