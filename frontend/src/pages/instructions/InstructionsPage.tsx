import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import {
  Card,
  EmptyState,
  ErrorMessage,
  FormField,
  LoadingState,
  PrimaryButton,
  SearchInput,
  SecondaryButton,
  StatusBadge,
} from '../../components/common/Common'
import { DataTable } from '../../components/common/DataTable'
import { Modal } from '../../components/common/Overlays'
import type {
  InstructionRecord,
  OrganisationOption,
  ContactOption,
  IncidentOption,
  EmployeeOption,
} from '../../types/instructions'
import {
  createInstruction,
  createOrganisation,
  getActiveEmployees,
  getContacts,
  getCurrentEmployee,
  getIncidents,
  getInstructions,
  getOrganisations,
} from '../../services/instructions/instructionService'

function statusTone(status: string) {
  const value = status.toLowerCase()
  if (value.includes('closed') || value.includes('complete')) return 'teal' as const
  if (value.includes('cancel') || value.includes('hold')) return 'red' as const
  if (value.includes('progress') || value.includes('active')) return 'amber' as const
  return 'slate' as const
}

export default function InstructionsPage() {
  const [instructions, setInstructions] = useState<InstructionRecord[]>([])
  const [organisations, setOrganisations] = useState<OrganisationOption[]>([])
  const [contacts, setContacts] = useState<ContactOption[]>([])
  const [incidents, setIncidents] = useState<IncidentOption[]>([])
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [currentEmployee, setCurrentEmployee] = useState<EmployeeOption | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  const [organisationId, setOrganisationId] = useState('')
  const [organisationSearch, setOrganisationSearch] = useState('')
  const [addOrganisationOpen, setAddOrganisationOpen] = useState(false)
  const [organisationName, setOrganisationName] = useState('')
  const [organisationTradingName, setOrganisationTradingName] = useState('')
  const [organisationEmail, setOrganisationEmail] = useState('')
  const [organisationTelephone, setOrganisationTelephone] = useState('')
  const [creatingOrganisation, setCreatingOrganisation] = useState(false)
  const [contactId, setContactId] = useState('')
  const [incidentId, setIncidentId] = useState('')
  const [instructionType, setInstructionType] = useState('survey')
  const [receivedVia, setReceivedVia] = useState('')
  const [receivedDate, setReceivedDate] = useState(() => new Date().toISOString().slice(0, 16))
  const [instructionDate, setInstructionDate] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [priority, setPriority] = useState('normal')
  const [dueDate, setDueDate] = useState('')
  const [clientReference, setClientReference] = useState('')
  const [originalReference, setOriginalReference] = useState('')
  const [description, setDescription] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rows, orgs, incidentRows, employeeRows, employee] = await Promise.all([
        getInstructions(),
        getOrganisations(),
        getIncidents(),
        getActiveEmployees(),
        getCurrentEmployee(),
      ])
      setInstructions(rows)
      setOrganisations(orgs)
      setIncidents(incidentRows)
      setEmployees(employeeRows)
      setCurrentEmployee(employee)
      if (employee) setAssignedTo((value) => value || employee.id)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load instructions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => void load())
  }, [])

  const organisationMap = useMemo(
    () => new Map(organisations.map((organisation) => [organisation.id, organisation])),
    [organisations],
  )
  const incidentMap = useMemo(
    () => new Map(incidents.map((incident) => [incident.id, incident])),
    [incidents],
  )
  const employeeMap = useMemo(
    () => new Map(employees.map((employee) => [employee.id, employee])),
    [employees],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return instructions
    return instructions.filter((instruction) => {
      const organisation = organisationMap.get(instruction.organisation_id)
      const incident = instruction.incident_id ? incidentMap.get(instruction.incident_id) : null
      return [
        instruction.instruction_ref,
        instruction.axionix_reference,
        instruction.client_reference,
        instruction.instruction_type,
        instruction.status,
        instruction.description,
        organisation?.name,
        organisation?.trading_name,
        incident?.incident_ref,
      ].some((value) => value?.toLowerCase().includes(term))
    })
  }, [instructions, search, organisationMap, incidentMap])

  const handleOrganisationChange = async (nextOrganisationName: string) => {
    setOrganisationSearch(nextOrganisationName)
    setContactId('')
    setContacts([])

    const matchedOrganisation = organisations.find((organisation) => {
      const label = organisation.trading_name ?? organisation.name
      return label.toLowerCase() === nextOrganisationName.trim().toLowerCase()
    })

    if (!matchedOrganisation) {
      setOrganisationId('')
      return
    }

    setOrganisationId(matchedOrganisation.id)
    try {
      setContacts(await getContacts(matchedOrganisation.id))
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to load contacts.')
    }
  }

  const openNewOrganisation = () => {
    setOrganisationName(organisationSearch.trim())
    setOrganisationTradingName(organisationSearch.trim())
    setOrganisationEmail('')
    setOrganisationTelephone('')
    setAddOrganisationOpen(true)
  }

  const resetCreateForm = () => {
    setOrganisationId('')
    setOrganisationSearch('')
    setAddOrganisationOpen(false)
    setOrganisationName('')
    setOrganisationTradingName('')
    setOrganisationEmail('')
    setOrganisationTelephone('')
    setContactId('')
    setIncidentId('')
    setInstructionType('survey')
    setReceivedVia('')
    setReceivedDate(new Date().toISOString().slice(0, 16))
    setInstructionDate('')
    setAssignedTo(currentEmployee?.id ?? '')
    setPriority('normal')
    setDueDate('')
    setClientReference('')
    setOriginalReference('')
    setDescription('')
    setCreateError(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!organisationId) {
      setCreateError('Choose an existing organisation or add the appointing organisation first.')
      return
    }
    setSubmitting(true)
    setCreateError(null)
    try {
      await createInstruction({
        organisation_id: organisationId,
        contact_id: contactId || null,
        incident_id: incidentId || null,
        instruction_type: instructionType,
        received_via: receivedVia || null,
        date_received: receivedDate ? new Date(receivedDate).toISOString() : null,
        instruction_date: instructionDate ? new Date(instructionDate).toISOString() : null,
        received_by: currentEmployee?.id ?? null,
        assigned_to: assignedTo || null,
        priority: priority || null,
        due_date: dueDate || null,
        description: description || null,
        status: 'received',
        client_reference: clientReference || null,
        original_instruction_reference: originalReference || null,
      })
      resetCreateForm()
      setCreateOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create the instruction.')
    } finally {
      setSubmitting(false)
    }
  }

  const submitNewOrganisation = async () => {
    if (!organisationName.trim()) {
      setCreateError('Organisation name is required.')
      return
    }

    setCreatingOrganisation(true)
    setCreateError(null)
    try {
      const organisation = await createOrganisation({
        name: organisationName.trim(),
        trading_name: organisationTradingName.trim() || null,
        email: organisationEmail.trim() || null,
        telephone: organisationTelephone.trim() || null,
      })
      setOrganisations((current) => [...current, organisation].sort((a, b) =>
        (a.trading_name ?? a.name).localeCompare(b.trading_name ?? b.name)
      ))
      setOrganisationId(organisation.id)
      setOrganisationSearch(organisation.trading_name ?? organisation.name)
      setOrganisations(await getOrganisations())
      setContacts(await getContacts(organisation.id))
      setAddOrganisationOpen(false)
    } catch (cause) {
      if (cause instanceof Error) {
        setCreateError(cause.message)
      } else if (typeof cause === 'object' && cause !== null && 'message' in cause) {
        setCreateError(String(cause.message))
      } else {
        setCreateError('Unable to create the organisation.')
      }
    } finally {
      setCreatingOrganisation(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Instructions"
        description="Appointments received from insurers, clients and appointing parties"
        breadcrumbs={[{ label: 'Axionix' }, { label: 'Instructions' }]}
        actions={
          <>
            <SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton>
            <PrimaryButton onClick={() => setCreateOpen(true)}><Plus size={16} />New instruction</PrimaryButton>
          </>
        }
      />

      <Card>
        <div className="border-b border-slate-200 p-4">
          <div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search instructions" /></div>
        </div>
        {loading ? <LoadingState message="Loading instructions…" /> : error ? (
          <div className="p-5"><ErrorMessage message={error} /></div>
        ) : instructions.length === 0 ? (
          <EmptyState
            title="No instructions found"
            description="Create the first instruction to begin an operational workflow."
            action={<PrimaryButton onClick={() => setCreateOpen(true)}><Plus size={16} />New instruction</PrimaryButton>}
          />
        ) : (
          <DataTable headers={['Reference', 'Client', 'Type', 'Incident', 'Assigned to', 'Priority', 'Status']}>
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">No instructions match your search.</td></tr>
            ) : filtered.map((instruction) => {
              const organisation = organisationMap.get(instruction.organisation_id)
              const incident = instruction.incident_id ? incidentMap.get(instruction.incident_id) : null
              const assignee = instruction.assigned_to ? employeeMap.get(instruction.assigned_to) : null
              return (
                <tr key={instruction.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{instruction.instruction_ref ?? instruction.axionix_reference ?? 'Pending reference'}</p>
                    {instruction.client_reference && <p className="mt-0.5 text-xs text-slate-500">Client: {instruction.client_reference}</p>}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700">{organisation?.trading_name ?? organisation?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-slate-700">{instruction.instruction_type}</td>
                  <td className="px-4 py-3 text-sm text-slate-700">{incident?.incident_ref ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-slate-700">{assignee ? `${assignee.first_name} ${assignee.last_name}` : 'Unassigned'}</td>
                  <td className="px-4 py-3"><StatusBadge tone={instruction.priority?.toLowerCase() === 'high' ? 'red' : instruction.priority?.toLowerCase() === 'urgent' ? 'amber' : 'slate'}>{instruction.priority ?? 'Normal'}</StatusBadge></td>
                  <td className="px-4 py-3"><StatusBadge tone={statusTone(instruction.status)}>{instruction.status}</StatusBadge></td>
                </tr>
              )
            })}
          </DataTable>
        )}
      </Card>

      <Modal open={createOpen} title="New instruction" onClose={() => !submitting && setCreateOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          {createError && <ErrorMessage message={createError} />}
          <FormField label="Appointing organisation *">
            <input
              required
              list="appointing-organisations"
              value={organisationSearch}
              onChange={(event) => void handleOrganisationChange(event.target.value)}
              placeholder="Type or select an organisation"
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
            />
            <datalist id="appointing-organisations">
              {organisations.map((organisation) => (
                <option key={organisation.id} value={organisation.trading_name ?? organisation.name} />
              ))}
            </datalist>
          </FormField>
          {organisationSearch.trim() && !organisationId && (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <span className="text-xs text-amber-800">Organisation not found in the directory.</span>
              <SecondaryButton type="button" onClick={openNewOrganisation} className="h-8 px-3"><Plus size={14} />Add organisation</SecondaryButton>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Contact">
              <select value={contactId} onChange={(event) => setContactId(event.target.value)} disabled={!organisationId} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600 disabled:bg-slate-100">
                <option value="">No contact selected</option>
                {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.first_name} {contact.last_name}</option>)}
              </select>
            </FormField>
            <FormField label="Linked incident">
              <select value={incidentId} onChange={(event) => setIncidentId(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600">
                <option value="">No incident linked</option>
                {incidents.map((incident) => <option key={incident.id} value={incident.id}>{incident.incident_ref}</option>)}
              </select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Instruction type *">
              <select required value={instructionType} onChange={(event) => setInstructionType(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600">
                <option value="survey">Survey</option>
                <option value="recovery">Recovery</option>
                <option value="survey_and_recovery">Survey and Recovery</option>
                <option value="other">Other</option>
              </select>
            </FormField>
            <FormField label="Priority">
              <select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600">
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Received via"><input value={receivedVia} onChange={(event) => setReceivedVia(event.target.value)} placeholder="Email, phone, portal…" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
            <FormField label="Date received"><input type="datetime-local" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Instruction date"><input type="datetime-local" value={instructionDate} onChange={(event) => setInstructionDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
            <FormField label="Due date"><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
          </div>
          <FormField label="Assigned to">
            <select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600">
              <option value="">Unassigned</option>
              {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.first_name} {employee.last_name}</option>)}
            </select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Client reference"><input value={clientReference} onChange={(event) => setClientReference(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
            <FormField label="Original instruction reference"><input value={originalReference} onChange={(event) => setOriginalReference(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
          </div>
          <FormField label="Description"><textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" /></FormField>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)} disabled={submitting}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create instruction'}</PrimaryButton>
          </div>
        </form>
        {addOrganisationOpen && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-3 text-sm font-semibold text-slate-800">New organisation</p>
            <div className="space-y-3">
              <FormField label="Organisation name *">
                <input required value={organisationName} onChange={(event) => setOrganisationName(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
              </FormField>
              <FormField label="Trading name">
                <input value={organisationTradingName} onChange={(event) => setOrganisationTradingName(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
              </FormField>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Email">
                  <input type="email" value={organisationEmail} onChange={(event) => setOrganisationEmail(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
                </FormField>
                <FormField label="Telephone">
                  <input value={organisationTelephone} onChange={(event) => setOrganisationTelephone(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
                </FormField>
              </div>
              <div className="flex justify-end gap-2">
                <SecondaryButton type="button" onClick={() => setAddOrganisationOpen(false)} disabled={creatingOrganisation}>Cancel</SecondaryButton>
                <PrimaryButton type="button" onClick={() => void submitNewOrganisation()} disabled={creatingOrganisation || !organisationName.trim()}>
                  {creatingOrganisation ? 'Adding…' : 'Add organisation'}
                </PrimaryButton>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
