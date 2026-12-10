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
import type { IncidentRecord } from '../../types/incidents'
import { createIncident, getCurrentEmployeeId, getIncidents } from '../../services/incidents/incidentService'

function statusTone(status: string) {
  const value = status.toLowerCase()
  if (value.includes('closed') || value.includes('conclud')) return 'teal' as const
  if (value.includes('cancel') || value.includes('suspend')) return 'red' as const
  if (value.includes('investig') || value.includes('progress') || value.includes('active')) return 'amber' as const
  return 'slate' as const
}

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  const [incidentType, setIncidentType] = useState('cargo_damage')
  const [incidentSubtype, setIncidentSubtype] = useState('')
  const [incidentDate, setIncidentDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [incidentTime, setIncidentTime] = useState('')
  const [reportedDate, setReportedDate] = useState(() => new Date().toISOString().slice(0, 16))
  const [streetAddress, setStreetAddress] = useState('')
  const [city, setCity] = useState('')
  const [province, setProvince] = useState('')
  const [country, setCountry] = useState('South Africa')
  const [description, setDescription] = useState('')
  const [estimatedLoss, setEstimatedLoss] = useState('')
  const [currency, setCurrency] = useState('ZAR')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setIncidents(await getIncidents())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load incidents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => void load())
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return incidents
    return incidents.filter((incident) =>
      [incident.incident_ref, incident.incident_type, incident.incident_subtype, incident.location, incident.city, incident.province, incident.description, incident.status]
        .some((value) => value?.toLowerCase().includes(term)),
    )
  }, [incidents, search])

  const resetForm = () => {
    setIncidentType('cargo_damage')
    setIncidentSubtype('')
    setIncidentDate(new Date().toISOString().slice(0, 10))
    setIncidentTime('')
    setReportedDate(new Date().toISOString().slice(0, 16))
    setStreetAddress('')
    setCity('')
    setProvince('')
    setCountry('South Africa')
    setDescription('')
    setEstimatedLoss('')
    setCurrency('ZAR')
    setCreateError(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setCreateError(null)
    try {
      const employeeId = await getCurrentEmployeeId()
      await createIncident({
        incident_type: incidentType,
        incident_subtype: incidentSubtype || null,
        incident_date: incidentDate ? new Date(`${incidentDate}T${incidentTime || '00:00'}:00`).toISOString() : null,
        reported_date: reportedDate ? new Date(reportedDate).toISOString() : null,
        incident_time: incidentTime || null,
        location: [streetAddress, city, province, country].filter(Boolean).join(', ') || null,
        street_address: streetAddress || null,
        city: city || null,
        province: province || null,
        country: country || null,
        description: description || null,
        estimated_loss: estimatedLoss ? Number(estimatedLoss) : null,
        estimated_loss_currency: currency || null,
        status: 'active',
        created_by: employeeId,
      })
      resetForm()
      setCreateOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create the incident.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Incidents"
        description="Incident records and associated instructions"
        breadcrumbs={[{ label: 'Axionix' }, { label: 'Incidents' }]}
        actions={
          <>
            <SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton>
            <PrimaryButton onClick={() => setCreateOpen(true)}><Plus size={16} />New incident</PrimaryButton>
          </>
        }
      />

      <Card>
        <div className="border-b border-slate-200 p-4">
          <div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search incidents" /></div>
        </div>
        {loading ? <LoadingState message="Loading incidents…" /> : error ? (
          <div className="p-5"><ErrorMessage message={error} /></div>
        ) : incidents.length === 0 ? (
          <EmptyState
            title="No incidents found"
            description="Create an incident to record the event and link future instructions."
            action={<PrimaryButton onClick={() => setCreateOpen(true)}><Plus size={16} />New incident</PrimaryButton>}
          />
        ) : (
          <DataTable headers={['Reference', 'Type', 'Date', 'Location', 'Estimated loss', 'Status']}>
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No incidents match your search.</td></tr>
            ) : filtered.map((incident) => (
              <tr key={incident.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                <td className="px-4 py-3"><p className="font-semibold text-slate-900">{incident.incident_ref ?? 'Pending reference'}</p></td>
                <td className="px-4 py-3 text-sm text-slate-700">{incident.incident_subtype || incident.incident_type}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{incident.incident_date ? new Date(incident.incident_date).toLocaleDateString() : '—'}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{incident.location ?? incident.city ?? '—'}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{incident.estimated_loss == null ? '—' : `${incident.estimated_loss_currency ?? ''} ${Number(incident.estimated_loss).toLocaleString()}`}</td>
                <td className="px-4 py-3"><StatusBadge tone={statusTone(incident.status)}>{incident.status}</StatusBadge></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Card>

      <Modal open={createOpen} title="New incident" onClose={() => !submitting && setCreateOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          {createError && <ErrorMessage message={createError} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Incident type *">
              <select required value={incidentType} onChange={(event) => setIncidentType(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600">
                <option value="cargo_damage">Cargo damage</option>
                <option value="theft">Theft</option>
                <option value="accident">Accident</option>
                <option value="fire">Fire</option>
                <option value="natural_disaster">Natural disaster</option>
                <option value="other">Other</option>
              </select>
            </FormField>
            <FormField label="Subtype">
              <input value={incidentSubtype} onChange={(event) => setIncidentSubtype(event.target.value)} placeholder="Optional subtype" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Incident date">
              <input type="date" value={incidentDate} onChange={(event) => setIncidentDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
            </FormField>
            <FormField label="Incident time">
              <input type="time" value={incidentTime} onChange={(event) => setIncidentTime(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
            </FormField>
          </div>
          <FormField label="Reported date">
            <input type="datetime-local" value={reportedDate} onChange={(event) => setReportedDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
          </FormField>
          <FormField label="Street address">
            <input value={streetAddress} onChange={(event) => setStreetAddress(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="City"><input value={city} onChange={(event) => setCity(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
            <FormField label="Province"><input value={province} onChange={(event) => setProvince(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
            <FormField label="Country"><input value={country} onChange={(event) => setCountry(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Estimated loss"><input type="number" min="0" step="0.01" value={estimatedLoss} onChange={(event) => setEstimatedLoss(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
            <FormField label="Currency"><input value={currency} onChange={(event) => setCurrency(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600" /></FormField>
          </div>
          <FormField label="Description">
            <textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)} disabled={submitting}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create incident'}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  )
}
