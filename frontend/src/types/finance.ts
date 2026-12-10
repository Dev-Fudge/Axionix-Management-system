export interface InvoiceRecord {
  id: string
  invoice_number: string
  organisation_id: string
  invoice_date: string
  due_date: string | null
  total_amount: number | null
  currency: string | null
  status: string | null
  customer_reference: string | null
}

export interface PaymentRecord {
  id: string
  organisation_id: string | null
  payment_date: string
  amount: number
  payment_method: string | null
  bank_reference: string | null
  payment_status: string
}

export interface ExpenseRecord {
  id: string
  expense_category: string
  description: string | null
  expense_date: string
  amount: number
  vat_amount: number | null
  total_amount: number
  currency?: string | null
  approval_status: string
  payment_status: string
}

export interface ClientFundReceiptRecord {
  id: string
  recovery_id: string
  beneficiary_organisation_id: string
  payer_organisation_id: string | null
  amount_received: number
  receipt_date: string
  bank_reference: string | null
  notes: string | null
}

export interface ClientFundRemittanceRecord {
  id: string
  beneficiary_organisation_id: string
  remittance_date: string
  amount: number
  bank_reference: string | null
  status: string | null
}

export interface OrganisationOption {
  id: string
  name: string
  trading_name: string | null
}
