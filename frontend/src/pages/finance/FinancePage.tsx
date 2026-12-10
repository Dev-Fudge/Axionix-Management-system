import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, Landmark, ReceiptText, WalletCards, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, LoadingState, SearchInput, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { DataTable } from '../../components/common/DataTable'
import type {
  ClientFundReceiptRecord,
  ClientFundRemittanceRecord,
  ExpenseRecord,
  InvoiceRecord,
  OrganisationOption,
  PaymentRecord,
} from '../../types/finance'
import {
  getClientFundReceipts,
  getClientFundRemittances,
  getExpenses,
  getFinanceOrganisations,
  getInvoices,
  getPayments,
} from '../../services/finance/financeService'

 type FinanceTab = 'invoices' | 'payments' | 'expenses' | 'fund_receipts' | 'fund_remittances'

function money(value: number | null | undefined, currency = 'ZAR') {
  if (value == null) return '—'
  return `${currency} ${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function FinancePage() {
  const [tab, setTab] = useState<FinanceTab>('invoices')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([])
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [receipts, setReceipts] = useState<ClientFundReceiptRecord[]>([])
  const [remittances, setRemittances] = useState<ClientFundRemittanceRecord[]>([])
  const [organisations, setOrganisations] = useState<OrganisationOption[]>([])

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const results = await Promise.allSettled([
        getInvoices(),
        getPayments(),
        getExpenses(),
        getClientFundReceipts(),
        getClientFundRemittances(),
        getFinanceOrganisations(),
      ])

      const [invoiceResult, paymentResult, expenseResult, receiptResult, remittanceResult, organisationResult] = results
      if (invoiceResult.status === 'fulfilled') setInvoices(invoiceResult.value)
      else setInvoices([])
      if (paymentResult.status === 'fulfilled') setPayments(paymentResult.value)
      else setPayments([])
      if (expenseResult.status === 'fulfilled') setExpenses(expenseResult.value)
      else setExpenses([])
      if (receiptResult.status === 'fulfilled') setReceipts(receiptResult.value)
      else setReceipts([])
      if (remittanceResult.status === 'fulfilled') setRemittances(remittanceResult.value)
      else setRemittances([])
      if (organisationResult.status === 'fulfilled') setOrganisations(organisationResult.value)

      const rejection = results.find((result) => result.status === 'rejected')
      if (rejection?.status === 'rejected') {
        setError(rejection.reason instanceof Error ? rejection.reason.message : 'One or more finance records are unavailable.')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load finance records.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const organisationMap = useMemo(
    () => new Map(organisations.map((organisation) => [organisation.id, organisation])),
    [organisations],
  )

  const organisationName = (id: string | null) => {
    if (!id) return '—'
    const organisation = organisationMap.get(id)
    return organisation?.trading_name ?? organisation?.name ?? '—'
  }

  const invoiceTotal = useMemo(() => invoices.reduce((total, invoice) => total + Number(invoice.total_amount ?? 0), 0), [invoices])
  const paymentTotal = useMemo(() => payments.reduce((total, payment) => total + Number(payment.amount ?? 0), 0), [payments])
  const expenseTotal = useMemo(() => expenses.reduce((total, expense) => total + Number(expense.total_amount ?? 0), 0), [expenses])
  const receiptTotal = useMemo(() => receipts.reduce((total, receipt) => total + Number(receipt.amount_received ?? 0), 0), [receipts])
  const remittanceTotal = useMemo(() => remittances.reduce((total, remittance) => total + Number(remittance.amount ?? 0), 0), [remittances])

  const tabs: Array<{ id: FinanceTab; label: string; icon: typeof ReceiptText }> = [
    { id: 'invoices', label: 'Invoices', icon: ReceiptText },
    { id: 'payments', label: 'Payments received', icon: ArrowDownToLine },
    { id: 'expenses', label: 'Expenses', icon: WalletCards },
    { id: 'fund_receipts', label: 'Client funds held', icon: Landmark },
    { id: 'fund_remittances', label: 'Client remittances', icon: ArrowUpFromLine },
  ]

  const filteredInvoices = invoices.filter((invoice) => !search || [invoice.invoice_number, invoice.customer_reference, invoice.status, organisationName(invoice.organisation_id)].some((value) => value?.toLowerCase().includes(search.toLowerCase())))
  const filteredPayments = payments.filter((payment) => !search || [payment.bank_reference, payment.payment_method, payment.payment_status, organisationName(payment.organisation_id)].some((value) => value?.toLowerCase().includes(search.toLowerCase())))
  const filteredExpenses = expenses.filter((expense) => !search || [expense.expense_category, expense.description, expense.approval_status, expense.payment_status].some((value) => value?.toLowerCase().includes(search.toLowerCase())))
  const filteredReceipts = receipts.filter((receipt) => !search || [receipt.bank_reference, receipt.notes, organisationName(receipt.beneficiary_organisation_id), organisationName(receipt.payer_organisation_id)].some((value) => value?.toLowerCase().includes(search.toLowerCase())))
  const filteredRemittances = remittances.filter((remittance) => !search || [remittance.bank_reference, remittance.status, organisationName(remittance.beneficiary_organisation_id)].some((value) => value?.toLowerCase().includes(search.toLowerCase())))

  return <>
    <PageHeader title="Finance" description="Company revenue and client-held funds are recorded separately" breadcrumbs={[{ label: 'Axionix' }, { label: 'Finance' }]}
      actions={<SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton>} />

    <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Card className="p-4"><p className="text-xs text-slate-500">Invoice value</p><p className="mt-1 text-lg font-semibold text-slate-900">{money(invoiceTotal)}</p></Card>
      <Card className="p-4"><p className="text-xs text-slate-500">Payments received</p><p className="mt-1 text-lg font-semibold text-slate-900">{money(paymentTotal)}</p></Card>
      <Card className="p-4"><p className="text-xs text-slate-500">Expenses</p><p className="mt-1 text-lg font-semibold text-slate-900">{money(expenseTotal)}</p></Card>
      <Card className="p-4 border-teal-200 bg-teal-50/40"><p className="text-xs text-teal-700">Client funds received</p><p className="mt-1 text-lg font-semibold text-teal-900">{money(receiptTotal)}</p></Card>
      <Card className="p-4 border-teal-200 bg-teal-50/40"><p className="text-xs text-teal-700">Client funds remitted</p><p className="mt-1 text-lg font-semibold text-teal-900">{money(remittanceTotal)}</p></Card>
    </div>

    <Card>
      <div className="border-b border-slate-200 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {tabs.map((item) => { const Icon = item.icon; return <button key={item.id} onClick={() => { setTab(item.id); setSearch('') }} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${tab === item.id ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}><Icon size={16} />{item.label}</button> })}
          </div>
          <div className="w-full max-w-sm"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${tabs.find((item) => item.id === tab)?.label.toLowerCase()}`} /></div>
        </div>
      </div>

      {loading ? <LoadingState message="Loading finance records…" /> : error ? <div className="p-5"><ErrorMessage message={error} /></div> : tab === 'invoices' ? (
        invoices.length === 0 ? <EmptyState title="No invoices" description="No invoice records are available to you." /> : <DataTable headers={['Invoice', 'Organisation', 'Invoice date', 'Due date', 'Amount', 'Status']}>
          {filteredInvoices.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No matching invoices.</td></tr> : filteredInvoices.map((invoice) => <tr key={invoice.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 font-semibold text-slate-900">{invoice.invoice_number}</td><td className="px-4 py-3 text-sm text-slate-700">{organisationName(invoice.organisation_id)}</td><td className="px-4 py-3 text-sm text-slate-700">{new Date(invoice.invoice_date).toLocaleDateString()}</td><td className="px-4 py-3 text-sm text-slate-700">{invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : '—'}</td><td className="px-4 py-3 text-sm font-semibold text-slate-900">{money(invoice.total_amount, invoice.currency ?? 'ZAR')}</td><td className="px-4 py-3"><StatusBadge tone="slate">{invoice.status ?? 'Unknown'}</StatusBadge></td></tr>)}
        </DataTable>
      ) : tab === 'payments' ? (
        payments.length === 0 ? <EmptyState title="No payments received" description="No payment records are available to you." /> : <DataTable headers={['Organisation', 'Payment date', 'Amount', 'Method', 'Bank reference', 'Status']}>
          {filteredPayments.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No matching payments.</td></tr> : filteredPayments.map((payment) => <tr key={payment.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 text-sm text-slate-700">{organisationName(payment.organisation_id)}</td><td className="px-4 py-3 text-sm text-slate-700">{new Date(payment.payment_date).toLocaleDateString()}</td><td className="px-4 py-3 text-sm font-semibold text-slate-900">{money(payment.amount)}</td><td className="px-4 py-3 text-sm text-slate-700">{payment.payment_method ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{payment.bank_reference ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone="slate">{payment.payment_status}</StatusBadge></td></tr>)}
        </DataTable>
      ) : tab === 'expenses' ? (
        expenses.length === 0 ? <EmptyState title="No expenses" description="No expense records are available to you." /> : <DataTable headers={['Category', 'Description', 'Expense date', 'Amount', 'Approval', 'Payment']}>
          {filteredExpenses.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No matching expenses.</td></tr> : filteredExpenses.map((expense) => <tr key={expense.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 font-semibold text-slate-900">{expense.expense_category}</td><td className="px-4 py-3 text-sm text-slate-700">{expense.description ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{new Date(expense.expense_date).toLocaleDateString()}</td><td className="px-4 py-3 text-sm font-semibold text-slate-900">{money(expense.total_amount)}</td><td className="px-4 py-3"><StatusBadge tone="slate">{expense.approval_status}</StatusBadge></td><td className="px-4 py-3"><StatusBadge tone="slate">{expense.payment_status}</StatusBadge></td></tr>)}
        </DataTable>
      ) : tab === 'fund_receipts' ? (
        receipts.length === 0 ? <EmptyState title="No client fund receipts" description="No client-held fund receipts are available to you." /> : <DataTable headers={['Beneficiary', 'Payer', 'Receipt date', 'Amount received', 'Bank reference']}>
          {filteredReceipts.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">No matching receipts.</td></tr> : filteredReceipts.map((receipt) => <tr key={receipt.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 font-semibold text-slate-900">{organisationName(receipt.beneficiary_organisation_id)}</td><td className="px-4 py-3 text-sm text-slate-700">{organisationName(receipt.payer_organisation_id)}</td><td className="px-4 py-3 text-sm text-slate-700">{new Date(receipt.receipt_date).toLocaleDateString()}</td><td className="px-4 py-3 text-sm font-semibold text-teal-800">{money(receipt.amount_received)}</td><td className="px-4 py-3 text-sm text-slate-700">{receipt.bank_reference ?? '—'}</td></tr>)}
        </DataTable>
      ) : (
        remittances.length === 0 ? <EmptyState title="No client fund remittances" description="No remittance records are available to you." /> : <DataTable headers={['Beneficiary', 'Remittance date', 'Amount', 'Bank reference', 'Status']}>
          {filteredRemittances.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">No matching remittances.</td></tr> : filteredRemittances.map((remittance) => <tr key={remittance.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 font-semibold text-slate-900">{organisationName(remittance.beneficiary_organisation_id)}</td><td className="px-4 py-3 text-sm text-slate-700">{new Date(remittance.remittance_date).toLocaleDateString()}</td><td className="px-4 py-3 text-sm font-semibold text-teal-800">{money(remittance.amount)}</td><td className="px-4 py-3 text-sm text-slate-700">{remittance.bank_reference ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone="slate">{remittance.status ?? 'Unknown'}</StatusBadge></td></tr>)}
        </DataTable>
      )}
    </Card>
  </>
}
