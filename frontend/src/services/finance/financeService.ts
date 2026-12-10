import { supabase } from '../../lib/supabaseClient'
import type {
  ClientFundReceiptRecord,
  ClientFundRemittanceRecord,
  ExpenseRecord,
  InvoiceRecord,
  OrganisationOption,
  PaymentRecord,
} from '../../types/finance'

const missing = 'Supabase is not configured.'

async function loadTable<T>(table: string): Promise<T[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase.from(table).select('*').limit(500)
  if (error) throw error
  return (data ?? []) as T[]
}

export const getInvoices = () => loadTable<InvoiceRecord>('invoices')
export const getPayments = () => loadTable<PaymentRecord>('payments_received')
export const getExpenses = () => loadTable<ExpenseRecord>('expenses')
export const getClientFundReceipts = () => loadTable<ClientFundReceiptRecord>('client_fund_receipts')
export const getClientFundRemittances = () => loadTable<ClientFundRemittanceRecord>('client_fund_remittances')

export async function getFinanceOrganisations(): Promise<OrganisationOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('organisations')
    .select('id,name,trading_name')
    .order('name')
  if (error) throw error
  return (data ?? []) as OrganisationOption[]
}
