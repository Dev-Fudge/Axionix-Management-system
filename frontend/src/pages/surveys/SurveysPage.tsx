import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, FormField, LoadingState, PrimaryButton, SearchInput, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { DataTable } from '../../components/common/DataTable'
import { Modal } from '../../components/common/Overlays'
import type { SurveyEmployeeOption, SurveyIncidentOption, SurveyInstructionOption, SurveyRecord } from '../../types/surveys'
import { createSurvey, getSurveyCurrentEmployee, getSurveyEmployees, getSurveyIncidents, getSurveyInstructions, getSurveys } from '../../services/surveys/surveyService'

function tone(status: string) {
  const value = status.toLowerCase()
  if (value.includes('complete') || value.includes('submit')) return 'teal' as const
  if (value.includes('cancel') || value.includes('hold')) return 'red' as const
  if (value.includes('progress') || value.includes('scheduled') || value.includes('active')) return 'amber' as const
  return 'slate' as const
}

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<SurveyRecord[]>([])
  const [instructions, setInstructions] = useState<SurveyInstructionOption[]>([])
  const [incidents, setIncidents] = useState<SurveyIncidentOption[]>([])
  const [employees, setEmployees] = useState<SurveyEmployeeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)

  const [instructionId, setInstructionId] = useState('')
  const [incidentId, setIncidentId] = useState('')
  const [surveyType, setSurveyType] = useState('cargo_damage')
  const [assignedTo, setAssignedTo] = useState('')
  const [appointmentDate, setAppointmentDate] = useState('')
  const [inspectionLocation, setInspectionLocation] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState('normal')
  const [description, setDescription] = useState('')
  const [instructionsText, setInstructionsText] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rows, instructionRows, incidentRows, employeeRows, currentEmployee] = await Promise.all([
        getSurveys(), getSurveyInstructions(), getSurveyIncidents(), getSurveyEmployees(), getSurveyCurrentEmployee(),
      ])
      setSurveys(rows)
      setInstructions(instructionRows)
      setIncidents(incidentRows)
      setEmployees(employeeRows)
      if (currentEmployee) setAssignedTo((value) => value || currentEmployee)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load surveys.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const instructionMap = useMemo(() => new Map(instructions.map((item) => [item.id, item])), [instructions])
  const incidentMap = useMemo(() => new Map(incidents.map((item) => [item.id, item])), [incidents])
  const employeeMap = useMemo(() => new Map(employees.map((item) => [item.id, item])), [employees])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return surveys
    return surveys.filter((survey) => [survey.survey_ref, survey.survey_type, survey.status, survey.priority, survey.inspection_location, survey.survey_description]
      .some((value) => value?.toLowerCase().includes(term)))
  }, [surveys, search])

  const chooseInstruction = (nextInstructionId: string) => {
    setInstructionId(nextInstructionId)
    const instruction = instructions.find((item) => item.id === nextInstructionId)
    if (instruction?.incident_id) setIncidentId(instruction.incident_id)
  }

  const reset = () => {
    setInstructionId('')
    setIncidentId('')
    setSurveyType('cargo_damage')
    setAppointmentDate('')
    setInspectionLocation('')
    setDueDate('')
    setPriority('normal')
    setDescription('')
    setInstructionsText('')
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
      await createSurvey({
        instruction_id: instructionId,
        incident_id: incidentId,
        survey_type: surveyType,
        assigned_to: assignedTo || null,
        appointment_date: appointmentDate ? new Date(appointmentDate).toISOString() : null,
        inspection_location: inspectionLocation || null,
        due_date: dueDate || null,
        instructions: instructionsText || null,
        status: 'scheduled',
        priority: priority || null,
        survey_description: description || null,
      })
      reset()
      setOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create the survey.')
    } finally {
      setSubmitting(false)
    }
  }

  return <>
    <PageHeader title="Surveys" description="Independent survey assignments and workflows" breadcrumbs={[{ label: 'Axionix' }, { label: 'Surveys' }]}
      actions={<><SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton><PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New survey</PrimaryButton></>} />
    <Card>
      <div className="border-b border-slate-200 p-4"><div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search surveys" /></div></div>
      {loading ? <LoadingState message="Loading surveys…" /> : error ? <div className="p-5"><ErrorMessage message={error} /></div> : surveys.length === 0 ? <EmptyState title="No surveys found" description="Create a survey assignment linked to an instruction and incident." action={<PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New survey</PrimaryButton>} /> : <DataTable headers={['Reference', 'Instruction', 'Incident', 'Type', 'Assigned to', 'Due date', 'Status']}>
        {filtered.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">No surveys match your search.</td></tr> : filtered.map((survey) => {
          const instruction = instructionMap.get(survey.instruction_id)
          const incident = incidentMap.get(survey.incident_id)
          const employee = survey.assigned_to ? employeeMap.get(survey.assigned_to) : null
          return <tr key={survey.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
            <td className="px-4 py-3 font-semibold text-slate-900">{survey.survey_ref ?? 'Pending reference'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{instruction?.instruction_ref ?? instruction?.axionix_reference ?? '—'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{incident?.incident_ref ?? '—'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{survey.survey_type}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{employee ? `${employee.first_name} ${employee.last_name}` : 'Unassigned'}</td>
            <td className="px-4 py-3 text-sm text-slate-700">{survey.due_date ? new Date(`${survey.due_date}T00:00:00`).toLocaleDateString() : '—'}</td>
            <td className="px-4 py-3"><StatusBadge tone={tone(survey.status)}>{survey.status}</StatusBadge></td>
          </tr>
        })}
      </DataTable>}
    </Card>

    <Modal open={open} title="New survey" onClose={() => !submitting && setOpen(false)}>
      <form onSubmit={submit} className="space-y-4">
        {createError && <ErrorMessage message={createError} />}
        <FormField label="Instruction *"><select required value={instructionId} onChange={(event) => chooseInstruction(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Select instruction</option>{instructions.map((item) => <option key={item.id} value={item.id}>{item.instruction_ref ?? item.axionix_reference ?? item.id}</option>)}</select></FormField>
        <FormField label="Incident *"><select required value={incidentId} onChange={(event) => setIncidentId(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Select incident</option>{incidents.map((item) => <option key={item.id} value={item.id}>{item.incident_ref}</option>)}</select></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Survey type *"><select required value={surveyType} onChange={(event) => setSurveyType(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="cargo_damage">Cargo damage</option><option value="damage_inspection">Damage inspection</option><option value="risk_survey">Risk survey</option><option value="other">Other</option></select></FormField>
          <FormField label="Priority"><select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></FormField>
        </div>
        <FormField label="Assigned to"><select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Unassigned</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.first_name} {employee.last_name}</option>)}</select></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Appointment date"><input type="datetime-local" value={appointmentDate} onChange={(event) => setAppointmentDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
          <FormField label="Due date"><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        </div>
        <FormField label="Inspection location"><input value={inspectionLocation} onChange={(event) => setInspectionLocation(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        <FormField label="Survey description"><textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></FormField>
        <FormField label="Appointment instructions"><textarea rows={3} value={instructionsText} onChange={(event) => setInstructionsText(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></FormField>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><SecondaryButton type="button" onClick={() => setOpen(false)} disabled={submitting}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create survey'}</PrimaryButton></div>
      </form>
    </Modal>
  </>
}
