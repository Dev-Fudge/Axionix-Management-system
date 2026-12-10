import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, FormField, LoadingState, PrimaryButton, SearchInput, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { DataTable } from '../../components/common/DataTable'
import { Modal } from '../../components/common/Overlays'
import type { RecoveryRecord, RecoveryOption } from '../../types/recoveries'
import { createRecovery, getRecoveryCurrentEmployee, getRecoveryEmployees, getRecoveryInstructionIncidents, getRecoveryInstructions, getRecoveryIncidents, getRecoveries } from '../../services/recoveries/recoveryService'

function tone(status: string) {
  const value = status.toLowerCase()
  if (value.includes('closed') || value.includes('complete') || value.includes('settled')) return 'teal' as const
  if (value.includes('hold') || value.includes('cancel')) return 'red' as const
  if (value.includes('progress') || value.includes('investig') || value.includes('active')) return 'amber' as const
  return 'slate' as const
}

export default function RecoveriesPage() {
  const [recoveries, setRecoveries] = useState<RecoveryRecord[]>([])
  const [instructions, setInstructions] = useState<RecoveryOption[]>([])
  const [incidents, setIncidents] = useState<RecoveryOption[]>([])
  const [instructionIncidents, setInstructionIncidents] = useState<Record<string, string | null>>({})
  const [employees, setEmployees] = useState<Array<{ id: string; first_name: string; last_name: string }>>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)

  const [instructionId, setInstructionId] = useState('')
  const [incidentId, setIncidentId] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [priority, setPriority] = useState('normal')
  const [estimatedLoss, setEstimatedLoss] = useState('')
  const [potentialRecovery, setPotentialRecovery] = useState('')
  const [demandAmount, setDemandAmount] = useState('')
  const [amountReceived, setAmountReceived] = useState('')
  const [dateReceived, setDateReceived] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [currency, setCurrency] = useState('ZAR')
  const [summary, setSummary] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rows, instructionRows, incidentRows, employeeRows, instructionMap, currentEmployee] = await Promise.all([
        getRecoveries(),
        getRecoveryInstructions(),
        getRecoveryIncidents(),
        getRecoveryEmployees(),
        getRecoveryInstructionIncidents(),
        getRecoveryCurrentEmployee(),
      ])
      setRecoveries(rows)
      setInstructions(instructionRows)
      setIncidents(incidentRows)
      setEmployees(employeeRows)
      setInstructionIncidents(instructionMap)
      if (currentEmployee) setAssignedTo((value) => value || currentEmployee)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load recoveries.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const employeeMap = useMemo(() => new Map(employees.map((employee) => [employee.id, employee])), [employees])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return recoveries
    return recoveries.filter((recovery) => [recovery.recovery_ref, recovery.status, recovery.priority, recovery.currency, recovery.investigation_summary]
      .some((value) => value?.toLowerCase().includes(term)))
  }, [recoveries, search])

  const chooseInstruction = (nextId: string) => {
    setInstructionId(nextId)
    const linkedIncident = instructionIncidents[nextId]
    if (linkedIncident) setIncidentId(linkedIncident)
  }

  const reset = () => {
    setInstructionId('')
    setIncidentId('')
    setPriority('normal')
    setEstimatedLoss('')
    setPotentialRecovery('')
    setDemandAmount('')
    setAmountReceived('')
    setDateReceived('')
    setDueDate('')
    setCurrency('ZAR')
    setSummary('')
    setCreateError(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!instructionId || !incidentId) {
      setCreateError('Select both an instruction and an incident.')
      return
    }
    setSubmitting(true)
    setCreateError(null)
    try {
      await createRecovery({
        instruction_id: instructionId,
        incident_id: incidentId,
        assigned_to: assignedTo || null,
        priority: priority || null,
        estimated_loss: estimatedLoss ? Number(estimatedLoss) : null,
        potential_recovery_amount: potentialRecovery ? Number(potentialRecovery) : null,
        demand_amount: demandAmount ? Number(demandAmount) : null,
        amount_received: amountReceived ? Number(amountReceived) : null,
        date_received: dateReceived || null,
        due_date: dueDate || null,
        investigation_summary: summary || null,
        currency: currency || null,
      })
      reset()
      setOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create the recovery.')
    } finally {
      setSubmitting(false)
    }
  }

  return <>
    <PageHeader title="Recoveries" description="Independent recovery assignments and workflows" breadcrumbs={[{ label: 'Axionix' }, { label: 'Recoveries' }]}
      actions={<><SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton><PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New recovery</PrimaryButton></>} />
    <Card>
      <div className="border-b border-slate-200 p-4"><div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search recoveries" /></div></div>
      {loading ? <LoadingState message="Loading recoveries…" /> : error ? <div className="p-5"><ErrorMessage message={error} /></div> : recoveries.length === 0 ? <EmptyState title="No recoveries found" description="Create a recovery assignment linked to an instruction and incident." action={<PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New recovery</PrimaryButton>} /> : <DataTable headers={['Reference', 'Instruction', 'Incident', 'Assigned to', 'Estimated loss', 'Amount received', 'Status']}>
        {filtered.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">No recoveries match your search.</td></tr> : filtered.map((recovery) => {
          const employee = recovery.assigned_to ? employeeMap.get(recovery.assigned_to) : null
          return <tr key={recovery.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
            <td className="px-4 py-3 font-semibold text-slate-900">{recovery.recovery_ref ?? 'Pending reference'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{instructions.find((item) => item.id === recovery.instruction_id)?.reference ?? '—'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{incidents.find((item) => item.id === recovery.incident_id)?.reference ?? '—'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{employee ? `${employee.first_name} ${employee.last_name}` : 'Unassigned'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{recovery.estimated_loss == null ? '—' : `${recovery.currency ?? ''} ${Number(recovery.estimated_loss).toLocaleString()}`}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{recovery.amount_received == null ? '—' : `${recovery.currency ?? ''} ${Number(recovery.amount_received).toLocaleString()}`}</td>
            <td className="px-4 py-3"><StatusBadge tone={tone(recovery.status)}>{recovery.status}</StatusBadge></td>
          </tr>
        })}
      </DataTable>}
    </Card>

    <Modal open={open} title="New recovery" onClose={() => !submitting && setOpen(false)}>
      <form onSubmit={submit} className="space-y-4">
        {createError && <ErrorMessage message={createError} />}
        <FormField label="Instruction *"><select required value={instructionId} onChange={(event) => chooseInstruction(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Select instruction</option>{instructions.map((item) => <option key={item.id} value={item.id}>{item.reference}</option>)}</select></FormField>
        <FormField label="Incident *"><select required value={incidentId} onChange={(event) => setIncidentId(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Select incident</option>{incidents.map((item) => <option key={item.id} value={item.id}>{item.reference}</option>)}</select></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Assigned to"><select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Unassigned</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.first_name} {employee.last_name}</option>)}</select></FormField>
          <FormField label="Priority"><select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Estimated loss"><input type="number" min="0" step="0.01" value={estimatedLoss} onChange={(event) => setEstimatedLoss(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
          <FormField label="Potential recovery"><input type="number" min="0" step="0.01" value={potentialRecovery} onChange={(event) => setPotentialRecovery(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Demand amount"><input type="number" min="0" step="0.01" value={demandAmount} onChange={(event) => setDemandAmount(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
          <FormField label="Amount received"><input type="number" min="0" step="0.01" value={amountReceived} onChange={(event) => setAmountReceived(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Date received"><input type="date" value={dateReceived} onChange={(event) => setDateReceived(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
          <FormField label="Due date"><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
          <FormField label="Currency"><input value={currency} onChange={(event) => setCurrency(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        </div>
        <FormField label="Investigation summary"><textarea rows={4} value={summary} onChange={(event) => setSummary(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></FormField>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><SecondaryButton type="button" onClick={() => setOpen(false)} disabled={submitting}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create recovery'}</PrimaryButton></div>
      </form>
    </Modal>
  </>
}
