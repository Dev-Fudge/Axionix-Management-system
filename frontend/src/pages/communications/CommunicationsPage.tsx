import { useEffect, useMemo, useState, type FormEvent, type ChangeEvent } from 'react'
import { Plus, RefreshCw, Upload, Mail, Phone, CalendarDays, MessageSquare, ArrowDownLeft, ArrowUpRight, X, ChevronRight, Clock3, Paperclip } from 'lucide-react'
import PostalMime from 'postal-mime'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, FormField, LoadingState, PrimaryButton, SearchInput, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { Modal } from '../../components/common/Overlays'
import type { CommunicationOption, CommunicationRecord, ResolvedCommunicationLink } from '../../types/communications'
import { createCommunication, createCommunicationLink, getCommunicationContacts, getCommunicationCurrentEmployee, getCommunicationLinkOptions, getCommunicationOrganisations, getCommunications, getResolvedCommunicationLinks } from '../../services/communications/communicationService'

export default function CommunicationsPage() {
  const [communications, setCommunications] = useState<CommunicationRecord[]>([])
  const [organisations, setOrganisations] = useState<CommunicationOption[]>([])
  const [contacts, setContacts] = useState<CommunicationOption[]>([])
  const [linkOptions, setLinkOptions] = useState<CommunicationOption[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [followUpFilter, setFollowUpFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [links, setLinks] = useState<Record<string, ResolvedCommunicationLink[]>>({})
  const [open, setOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const [communicationType, setCommunicationType] = useState('email')
  const [direction, setDirection] = useState('inbound')
  const [subject, setSubject] = useState('')
  const [sender, setSender] = useState('')
  const [recipient, setRecipient] = useState('')
  const [organisationId, setOrganisationId] = useState('')
  const [contactId, setContactId] = useState('')
  const [communicationDate, setCommunicationDate] = useState(() => new Date().toISOString().slice(0, 16))
  const [body, setBody] = useState('')
  const [followUpRequired, setFollowUpRequired] = useState(false)
  const [followUpDate, setFollowUpDate] = useState('')
  const [followUpNotes, setFollowUpNotes] = useState('')
  const [visibility, setVisibility] = useState('standard')
  const [recordType, setRecordType] = useState('')
  const [recordId, setRecordId] = useState('')
  const [linkDescription, setLinkDescription] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rows, orgRows] = await Promise.all([getCommunications(), getCommunicationOrganisations()])
      setCommunications(rows)
      setOrganisations(orgRows)
      setLinks(await getResolvedCommunicationLinks(rows.map((communication) => communication.id)))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load correspondence.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const organisationMap = useMemo(() => new Map(organisations.map((organisation) => [organisation.id, organisation])), [organisations])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return communications.filter((communication) => {
      const matchesSearch = !term || [communication.subject, communication.sender, communication.recipient, communication.communication_type, communication.direction, communication.body]
        .some((value) => value?.toLowerCase().includes(term))
      const matchesType = typeFilter === 'all' || communication.communication_type === typeFilter
      const matchesFollowUp = followUpFilter === 'all' ||
        (followUpFilter === 'required' && communication.follow_up_required) ||
        (followUpFilter === 'none' && !communication.follow_up_required)
      return matchesSearch && matchesType && matchesFollowUp
    })
  }, [communications, search, typeFilter, followUpFilter])

  const handleOrganisationChange = async (nextId: string) => {
    setOrganisationId(nextId)
    setContactId('')
    setContacts([])
    if (!nextId) return
    try { setContacts(await getCommunicationContacts(nextId)) } catch (cause) { setCreateError(cause instanceof Error ? cause.message : 'Unable to load contacts.') }
  }

  const handleRecordTypeChange = async (nextType: string) => {
    setRecordType(nextType)
    setRecordId('')
    setLinkOptions([])
    if (!nextType) return
    try { setLinkOptions(await getCommunicationLinkOptions(nextType)) } catch (cause) { setCreateError(cause instanceof Error ? cause.message : 'Unable to load related records.') }
  }

  const reset = () => {
    setCommunicationType('email'); setDirection('inbound'); setSubject(''); setSender(''); setRecipient(''); setOrganisationId(''); setContactId(''); setCommunicationDate(new Date().toISOString().slice(0, 16)); setBody(''); setFollowUpRequired(false); setFollowUpDate(''); setFollowUpNotes(''); setVisibility('standard'); setRecordType(''); setRecordId(''); setLinkDescription(''); setContacts([]); setLinkOptions([]); setCreateError(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setCreateError(null)
    try {
      const employeeId = await getCommunicationCurrentEmployee()
      const communication = await createCommunication({
        communication_type: communicationType,
        direction: communicationType === 'internal_note' ? 'internal' : direction,
        subject: subject.trim() || null,
        sender: sender.trim() || null,
        recipient: recipient.trim() || null,
        organisation_id: organisationId || null,
        contact_id: contactId || null,
        communication_date: communicationDate ? new Date(communicationDate).toISOString() : null,
        body: body.trim() || null,
        follow_up_required: followUpRequired,
        follow_up_date: followUpDate || null,
        follow_up_notes: followUpNotes.trim() || null,
        internal_note_visibility: communicationType === 'internal_note' ? visibility : 'standard',
        imported_by: employeeId,
        external_message_id: null,
        import_filename: null,
        import_format: null,
      })
      if (recordType && recordId) await createCommunicationLink(communication.id, recordType, recordId, linkDescription.trim() || null)
      reset()
      setOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create correspondence.')
    } finally {
      setSubmitting(false)
    }
  }

  const selected = useMemo(
    () => communications.find((communication) => communication.id === selectedId) ?? null,
    [communications, selectedId],
  )

  return <>
    <PageHeader title="Correspondence" description="Correspondence linked to instructions and assignments" breadcrumbs={[{ label: 'Axionix' }, { label: 'Correspondence' }]}
      actions={<><SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton><SecondaryButton onClick={() => setImportOpen(true)}><Upload size={16} />Import email</SecondaryButton><PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New correspondence</PrimaryButton></>} />
    <Card>
      <div className="border-b border-slate-200 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search correspondence" /></div>
          <div className="flex flex-wrap gap-2">
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm"><option value="all">All types</option><option value="email">Email</option><option value="phone">Phone call</option><option value="meeting">Meeting</option><option value="letter">Letter</option><option value="message">Message</option><option value="internal_note">Internal note</option></select>
            <select value={followUpFilter} onChange={(event) => setFollowUpFilter(event.target.value)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm"><option value="all">All follow-ups</option><option value="required">Follow-up required</option><option value="none">No follow-up</option></select>
          </div>
        </div>
      </div>
      {loading ? <LoadingState message="Loading correspondence…" /> : error ? <div className="p-5"><ErrorMessage message={error} /></div> : communications.length === 0 ? (
        <EmptyState title="No correspondence found" description="Create an email, call, meeting, letter or internal note." action={<PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New correspondence</PrimaryButton>} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching correspondence" description="Adjust the search or selected filters." />
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((communication) => {
            const organisation = communication.organisation_id ? organisationMap.get(communication.organisation_id) : null
            const linkCount = (links[communication.id] ?? []).length
            const TypeIcon = communication.communication_type === 'email' ? Mail : communication.communication_type === 'phone' ? Phone : communication.communication_type === 'meeting' ? CalendarDays : MessageSquare
            const inbound = communication.direction === 'inbound'
            return (
              <button key={communication.id} onClick={() => setSelectedId(communication.id)} className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] gap-3 px-4 py-4 text-left transition hover:bg-slate-50 sm:px-5 ${selectedId === communication.id ? 'bg-teal-50/50' : ''}`}>
                <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                  <TypeIcon size={18} />
                  <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-white text-slate-500">{inbound ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-slate-900">{communication.subject ?? 'Untitled correspondence'}</p>
                    {communication.import_format === 'eml' && <StatusBadge tone="navy">Imported</StatusBadge>}
                  </div>
                  <p className="mt-1 truncate text-sm text-slate-600">{communication.sender ? `${communication.sender}${communication.recipient ? ` → ${communication.recipient}` : ''}` : organisation?.label ?? 'No organisation'}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">{communication.body ?? 'No message body recorded.'}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {organisation && <StatusBadge tone="slate">{organisation.label}</StatusBadge>}
                    {linkCount > 0 && <StatusBadge tone="teal">{linkCount} linked record{linkCount === 1 ? '' : 's'}</StatusBadge>}
                    {communication.follow_up_required && <StatusBadge tone="amber"><span className="mr-1 inline-flex"><Clock3 size={11} /></span>{communication.follow_up_date ?? 'Follow-up required'}</StatusBadge>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="whitespace-nowrap text-xs text-slate-400">{communication.communication_date ? new Date(communication.communication_date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'No date'}</span>
                  <ChevronRight size={16} className="text-slate-300" />
                </div>
              </button>
            )
          })}
        </div>
      )}
    </Card>

    {selected && <>
      <button aria-label="Close correspondence detail" className="fixed inset-0 z-40 bg-slate-950/20 lg:hidden" onClick={() => setSelectedId(null)} />
      <aside className="fixed bottom-0 right-0 top-0 z-50 w-full max-w-md overflow-y-auto border-l border-slate-200 bg-white shadow-2xl">
        <header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0 pr-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{selected.communication_type.replace('_', ' ')}</p>
            <h2 className="mt-1 truncate text-lg font-semibold text-slate-950">{selected.subject ?? 'Untitled correspondence'}</h2>
          </div>
          <button aria-label="Close detail" onClick={() => setSelectedId(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
        </header>
        <div className="space-y-5 p-5">
          <div className="flex flex-wrap gap-2">
            <StatusBadge tone={selected.direction === 'inbound' ? 'navy' : 'teal'}>{selected.direction === 'inbound' ? 'Inbound' : selected.direction === 'outbound' ? 'Outbound' : 'Internal'}</StatusBadge>
            {selected.import_format === 'eml' && <StatusBadge tone="navy"><span className="mr-1 inline-flex"><Paperclip size={11} /></span>{selected.import_filename ?? 'Downloaded email'}</StatusBadge>}
            <StatusBadge tone={selected.internal_note_visibility === 'restricted' ? 'red' : 'slate'}>{selected.internal_note_visibility === 'restricted' ? 'Restricted' : 'Standard visibility'}</StatusBadge>
          </div>
          <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div><dt className="text-xs text-slate-400">Sender</dt><dd className="mt-0.5 font-medium text-slate-800">{selected.sender ?? 'Not recorded'}</dd></div>
            <div><dt className="text-xs text-slate-400">Recipient</dt><dd className="mt-0.5 font-medium text-slate-800">{selected.recipient ?? 'Not recorded'}</dd></div>
            <div><dt className="text-xs text-slate-400">Date</dt><dd className="mt-0.5 font-medium text-slate-800">{selected.communication_date ? new Date(selected.communication_date).toLocaleString() : 'Not recorded'}</dd></div>
            {selected.external_message_id && <div><dt className="text-xs text-slate-400">Message ID</dt><dd className="mt-0.5 break-all font-medium text-slate-800">{selected.external_message_id}</dd></div>}
          </dl>
          <section><h3 className="mb-2 text-sm font-semibold text-slate-900">Message</h3><div className="rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 whitespace-pre-wrap text-slate-700">{selected.body ?? 'No message body recorded.'}</div></section>
          {(links[selected.id] ?? []).length > 0 && <section><h3 className="mb-2 text-sm font-semibold text-slate-900">Related records</h3><div className="flex flex-wrap gap-2">{(links[selected.id] ?? []).map((link) => <StatusBadge key={link.id} tone="teal"><span className="mr-1 capitalize">{link.record_type}:</span>{link.label}</StatusBadge>)}</div></section>}
          {selected.follow_up_required && <section className="rounded-xl border border-amber-200 bg-amber-50 p-4"><h3 className="text-sm font-semibold text-amber-900">Follow-up required</h3><p className="mt-1 text-sm text-amber-800">{selected.follow_up_date ?? 'Date not set'}</p>{selected.follow_up_notes && <p className="mt-1 text-sm text-amber-800">{selected.follow_up_notes}</p>}</section>}
        </div>
      </aside>
    </>}

    <Modal open={open} title="New correspondence" onClose={() => !submitting && setOpen(false)}>
      <form onSubmit={submit} className="space-y-4">
        {createError && <ErrorMessage message={createError} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Communication type *"><select required value={communicationType} onChange={(event) => setCommunicationType(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="email">Email</option><option value="phone">Phone call</option><option value="meeting">Meeting</option><option value="letter">Letter</option><option value="message">Message</option><option value="internal_note">Internal note</option></select></FormField>
          {communicationType !== 'internal_note' ? <FormField label="Direction"><select value={direction} onChange={(event) => setDirection(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="inbound">Inbound</option><option value="outbound">Outbound</option></select></FormField> : <FormField label="Visibility"><select value={visibility} onChange={(event) => setVisibility(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="standard">Standard</option><option value="restricted">Restricted</option></select></FormField>}
        </div>
        <FormField label="Subject"><input value={subject} onChange={(event) => setSubject(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Sender"><input value={sender} onChange={(event) => setSender(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
          <FormField label="Recipient"><input value={recipient} onChange={(event) => setRecipient(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Organisation"><select value={organisationId} onChange={(event) => void handleOrganisationChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">No organisation</option>{organisations.map((organisation) => <option key={organisation.id} value={organisation.id}>{organisation.label}</option>)}</select></FormField>
          <FormField label="Contact"><select value={contactId} onChange={(event) => setContactId(event.target.value)} disabled={!organisationId} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm disabled:bg-slate-100"><option value="">No contact</option>{contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.label}</option>)}</select></FormField>
        </div>
        <FormField label="Communication date"><input type="datetime-local" value={communicationDate} onChange={(event) => setCommunicationDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        <FormField label="Message or notes"><textarea rows={5} value={body} onChange={(event) => setBody(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></FormField>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={followUpRequired} onChange={(event) => setFollowUpRequired(event.target.checked)} />Follow-up required</label>
        {followUpRequired && <div className="grid gap-4 sm:grid-cols-2"><FormField label="Follow-up date"><input type="date" value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Follow-up notes"><input value={followUpNotes} onChange={(event) => setFollowUpNotes(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div>}
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Related record type"><select value={recordType} onChange={(event) => void handleRecordTypeChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">No related record</option><option value="instruction">Instruction</option><option value="incident">Incident</option><option value="survey">Survey</option><option value="recovery">Recovery</option></select></FormField><FormField label="Related record"><select value={recordId} onChange={(event) => setRecordId(event.target.value)} disabled={!recordType} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm disabled:bg-slate-100"><option value="">Select record</option>{linkOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></FormField></div>
        <FormField label="Link description"><input value={linkDescription} onChange={(event) => setLinkDescription(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><SecondaryButton type="button" onClick={() => setOpen(false)} disabled={submitting}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create correspondence'}</PrimaryButton></div>
      </form>
    </Modal>

    <Modal open={importOpen} title="Import downloaded email" onClose={() => !importing && setImportOpen(false)}>
      <form onSubmit={async (event) => {
        event.preventDefault()
        if (!importFile) {
          setImportError('Select an .eml file.')
          return
        }
        if (!importFile.name.toLowerCase().endsWith('.eml')) {
          setImportError('Only downloaded .eml email files are supported.')
          return
        }
        setImportError(null)
        setImporting(true)
        try {
          const parser = new PostalMime()
          const parsed = await parser.parse(await importFile.arrayBuffer())
          const senderAddress = parsed.from
          const senderName = senderAddress?.name || senderAddress?.address || null
          const recipients = (parsed.to ?? []).map((address) => address.name ? `${address.name} <${address.address}>` : address.address).join(', ') || null
          const communicationDate = parsed.date ? new Date(parsed.date).toISOString() : null
          const employeeId = await getCommunicationCurrentEmployee()
          const communication = await createCommunication({
            communication_type: 'email',
            direction: 'inbound',
            subject: parsed.subject?.trim() || null,
            sender: senderName,
            recipient: recipients,
            organisation_id: organisationId || null,
            contact_id: contactId || null,
            communication_date: communicationDate,
            body: parsed.text?.trim() || parsed.html?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || null,
            follow_up_required: false,
            follow_up_date: null,
            follow_up_notes: null,
            internal_note_visibility: 'standard',
            imported_by: employeeId,
            external_message_id: parsed.messageId ?? null,
            import_filename: importFile.name,
            import_format: 'eml',
          })
          if (recordType && recordId) await createCommunicationLink(communication.id, recordType, recordId, linkDescription.trim() || null)
          setImportFile(null)
          setImportOpen(false)
          reset()
          await load()
        } catch (cause) {
          setImportError(cause instanceof Error ? cause.message : 'Unable to import the downloaded email.')
        } finally {
          setImporting(false)
        }
      }} className="space-y-4">
        {importError && <ErrorMessage message={importError} />}
        <FormField label="Downloaded .eml file *">
          <input type="file" required accept=".eml,message/rfc822" onChange={(event: ChangeEvent<HTMLInputElement>) => setImportFile(event.target.files?.[0] ?? null)} className="block h-10 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Organisation">
            <select value={organisationId} onChange={(event) => void handleOrganisationChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm">
              <option value="">No organisation</option>
              {organisations.map((organisation) => <option key={organisation.id} value={organisation.id}>{organisation.label}</option>)}
            </select>
          </FormField>
          <FormField label="Contact">
            <select value={contactId} onChange={(event) => setContactId(event.target.value)} disabled={!organisationId} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm disabled:bg-slate-100">
              <option value="">No contact</option>
              {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.label}</option>)}
            </select>
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Related record type">
            <select value={recordType} onChange={(event) => void handleRecordTypeChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm">
              <option value="">No related record</option>
              <option value="instruction">Instruction</option>
              <option value="incident">Incident</option>
              <option value="survey">Survey</option>
              <option value="recovery">Recovery</option>
            </select>
          </FormField>
          <FormField label="Related record">
            <select value={recordId} onChange={(event) => setRecordId(event.target.value)} disabled={!recordType} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm disabled:bg-slate-100">
              <option value="">Select record</option>
              {linkOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </FormField>
        </div>
        <FormField label="Link description">
          <input value={linkDescription} onChange={(event) => setLinkDescription(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </FormField>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <SecondaryButton type="button" onClick={() => setImportOpen(false)} disabled={importing}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" disabled={importing || !importFile}>{importing ? 'Importing…' : 'Import email'}</PrimaryButton>
        </div>
      </form>
    </Modal>
  </>
}
