import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, Building2, UserRound } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, FormField, LoadingState, PrimaryButton, SearchInput, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { DataTable } from '../../components/common/DataTable'
import { Modal } from '../../components/common/Overlays'
import type { ContactRecord, OrganisationRecord } from '../../types/clients'
import { createContact, createOrganisation, getContacts, getOrganisations } from '../../services/clients/clientService'

export default function ClientsPage() {
  const [organisations, setOrganisations] = useState<OrganisationRecord[]>([])
  const [contacts, setContacts] = useState<ContactRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'organisations' | 'contacts'>('organisations')
  const [organisationOpen, setOrganisationOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)

  const [organisationName, setOrganisationName] = useState('')
  const [tradingName, setTradingName] = useState('')
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [vatNumber, setVatNumber] = useState('')
  const [organisationEmail, setOrganisationEmail] = useState('')
  const [organisationTelephone, setOrganisationTelephone] = useState('')
  const [physicalAddress, setPhysicalAddress] = useState('')
  const [province, setProvince] = useState('')
  const [country, setCountry] = useState('South Africa')
  const [organisationNotes, setOrganisationNotes] = useState('')

  const [organisationId, setOrganisationId] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [department, setDepartment] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [telephone, setTelephone] = useState('')
  const [mobile, setMobile] = useState('')
  const [contactMethod, setContactMethod] = useState('Email')
  const [isPrimary, setIsPrimary] = useState(false)
  const [contactNotes, setContactNotes] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [organisationRows, contactRows] = await Promise.all([getOrganisations(), getContacts()])
      setOrganisations(organisationRows)
      setContacts(contactRows)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load clients and contacts.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const organisationMap = useMemo(() => new Map(organisations.map((organisation) => [organisation.id, organisation])), [organisations])

  const filteredOrganisations = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return organisations
    return organisations.filter((organisation) => [organisation.organisation_ref, organisation.name, organisation.trading_name, organisation.registration_number, organisation.email, organisation.telephone, organisation.status]
      .some((value) => value?.toLowerCase().includes(term)))
  }, [organisations, search])

  const filteredContacts = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return contacts
    return contacts.filter((contact) => {
      const organisation = contact.organisation_id ? organisationMap.get(contact.organisation_id) : null
      return [contact.first_name, contact.last_name, contact.email, contact.mobile, contact.job_title, organisation?.name, organisation?.trading_name]
        .some((value) => value?.toLowerCase().includes(term))
    })
  }, [contacts, search, organisationMap])

  const submitOrganisation = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setCreateError(null)
    try {
      await createOrganisation({
        name: organisationName.trim(),
        trading_name: tradingName.trim() || null,
        registration_number: registrationNumber.trim() || null,
        vat_number: vatNumber.trim() || null,
        email: organisationEmail.trim() || null,
        telephone: organisationTelephone.trim() || null,
        physical_address: physicalAddress.trim() || null,
        province: province.trim() || null,
        country: country.trim() || null,
        status: 'active',
        is_active: true,
        notes: organisationNotes.trim() || null,
      })
      setOrganisationName(''); setTradingName(''); setRegistrationNumber(''); setVatNumber(''); setOrganisationEmail(''); setOrganisationTelephone(''); setPhysicalAddress(''); setProvince(''); setCountry('South Africa'); setOrganisationNotes('')
      setOrganisationOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create organisation.')
    } finally {
      setSubmitting(false)
    }
  }

  const submitContact = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setCreateError(null)
    try {
      await createContact({
        organisation_id: organisationId,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        job_title: jobTitle.trim() || null,
        department: department.trim() || null,
        email: contactEmail.trim() || null,
        telephone: telephone.trim() || null,
        mobile: mobile.trim() || null,
        preferred_contact_method: contactMethod || null,
        is_primary: isPrimary,
        is_active: true,
        notes: contactNotes.trim() || null,
      })
      setOrganisationId(''); setFirstName(''); setLastName(''); setJobTitle(''); setDepartment(''); setContactEmail(''); setTelephone(''); setMobile(''); setContactMethod('Email'); setIsPrimary(false); setContactNotes('')
      setContactOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create contact.')
    } finally {
      setSubmitting(false)
    }
  }

  return <>
    <PageHeader title="Clients & Contacts" description="Organisations and appointing-party contacts" breadcrumbs={[{ label: 'Axionix' }, { label: 'Clients & Contacts' }]}
      actions={<><SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton>{view === 'organisations' ? <PrimaryButton onClick={() => setOrganisationOpen(true)}><Plus size={16} />New organisation</PrimaryButton> : <PrimaryButton onClick={() => setContactOpen(true)}><Plus size={16} />New contact</PrimaryButton>}</>} />

    <div className="mb-4 flex gap-2"><SecondaryButton onClick={() => setView('organisations')} className={view === 'organisations' ? 'border-teal-600 bg-teal-50 text-teal-700' : ''}><Building2 size={16} />Organisations</SecondaryButton><SecondaryButton onClick={() => setView('contacts')} className={view === 'contacts' ? 'border-teal-600 bg-teal-50 text-teal-700' : ''}><UserRound size={16} />Contacts</SecondaryButton></div>

    <Card>
      <div className="border-b border-slate-200 p-4"><div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${view}`} /></div></div>
      {loading ? <LoadingState message={`Loading ${view}…`} /> : error ? <div className="p-5"><ErrorMessage message={error} /></div> : view === 'organisations' ? organisations.length === 0 ? <EmptyState title="No organisations found" description="Create an organisation to support instructions, incidents and appointments." action={<PrimaryButton onClick={() => setOrganisationOpen(true)}><Plus size={16} />New organisation</PrimaryButton>} /> : <DataTable headers={['Organisation', 'Reference', 'Email', 'Telephone', 'Province', 'Status']}>
        {filteredOrganisations.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No organisations match your search.</td></tr> : filteredOrganisations.map((organisation) => <tr key={organisation.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50"><td className="px-4 py-3"><p className="font-semibold text-slate-900">{organisation.trading_name ?? organisation.name}</p>{organisation.trading_name && <p className="text-xs text-slate-500">{organisation.name}</p>}</td><td className="px-4 py-3 text-sm text-slate-700">{organisation.organisation_ref ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{organisation.email ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{organisation.telephone ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{organisation.province ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone={organisation.is_active === false ? 'red' : 'teal'}>{organisation.is_active === false ? 'Inactive' : 'Active'}</StatusBadge></td></tr>)}
      </DataTable> : contacts.length === 0 ? <EmptyState title="No contacts found" description="Create a contact linked to an organisation." action={<PrimaryButton onClick={() => setContactOpen(true)}><Plus size={16} />New contact</PrimaryButton>} /> : <DataTable headers={['Contact', 'Organisation', 'Job title', 'Email', 'Mobile', 'Primary']}>
        {filteredContacts.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No contacts match your search.</td></tr> : filteredContacts.map((contact) => { const organisation = contact.organisation_id ? organisationMap.get(contact.organisation_id) : null; return <tr key={contact.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50"><td className="px-4 py-3"><p className="font-semibold text-slate-900">{contact.first_name} {contact.last_name}</p><p className="text-xs text-slate-500">{contact.department ?? '—'}</p></td><td className="px-4 py-3 text-sm text-slate-700">{organisation?.trading_name ?? organisation?.name ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{contact.job_title ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{contact.email ?? '—'}</td><td className="px-4 py-3 text-sm text-slate-700">{contact.mobile ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone={contact.is_primary ? 'teal' : 'slate'}>{contact.is_primary ? 'Primary' : 'Secondary'}</StatusBadge></td></tr> })}
      </DataTable>}
    </Card>

    <Modal open={organisationOpen} title="New organisation" onClose={() => !submitting && setOrganisationOpen(false)}><form onSubmit={submitOrganisation} className="space-y-4">{createError && <ErrorMessage message={createError} />}<FormField label="Organisation name *"><input required value={organisationName} onChange={(event) => setOrganisationName(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Trading name"><input value={tradingName} onChange={(event) => setTradingName(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><div className="grid gap-4 sm:grid-cols-2"><FormField label="Registration number"><input value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="VAT number"><input value={vatNumber} onChange={(event) => setVatNumber(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div><div className="grid gap-4 sm:grid-cols-2"><FormField label="Email"><input type="email" value={organisationEmail} onChange={(event) => setOrganisationEmail(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Telephone"><input value={organisationTelephone} onChange={(event) => setOrganisationTelephone(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div><FormField label="Physical address"><input value={physicalAddress} onChange={(event) => setPhysicalAddress(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><div className="grid gap-4 sm:grid-cols-2"><FormField label="Province"><input value={province} onChange={(event) => setProvince(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Country"><input value={country} onChange={(event) => setCountry(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div><FormField label="Notes"><textarea rows={3} value={organisationNotes} onChange={(event) => setOrganisationNotes(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></FormField><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><SecondaryButton type="button" onClick={() => setOrganisationOpen(false)} disabled={submitting}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create organisation'}</PrimaryButton></div></form></Modal>

    <Modal open={contactOpen} title="New contact" onClose={() => !submitting && setContactOpen(false)}><form onSubmit={submitContact} className="space-y-4">{createError && <ErrorMessage message={createError} />}<FormField label="Organisation *"><select required value={organisationId} onChange={(event) => setOrganisationId(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Select organisation</option>{organisations.map((organisation) => <option key={organisation.id} value={organisation.id}>{organisation.trading_name ?? organisation.name}</option>)}</select></FormField><div className="grid gap-4 sm:grid-cols-2"><FormField label="First name *"><input required value={firstName} onChange={(event) => setFirstName(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Last name *"><input required value={lastName} onChange={(event) => setLastName(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div><div className="grid gap-4 sm:grid-cols-2"><FormField label="Job title"><input value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Department"><input value={department} onChange={(event) => setDepartment(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div><div className="grid gap-4 sm:grid-cols-2"><FormField label="Email"><input type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Telephone"><input value={telephone} onChange={(event) => setTelephone(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div><div className="grid gap-4 sm:grid-cols-2"><FormField label="Mobile"><input value={mobile} onChange={(event) => setMobile(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Preferred contact method"><select value={contactMethod} onChange={(event) => setContactMethod(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option>Email</option><option>Telephone</option><option>Mobile</option></select></FormField></div><label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={isPrimary} onChange={(event) => setIsPrimary(event.target.checked)} />Primary contact</label><FormField label="Notes"><textarea rows={3} value={contactNotes} onChange={(event) => setContactNotes(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></FormField><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><SecondaryButton type="button" onClick={() => setContactOpen(false)} disabled={submitting}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create contact'}</PrimaryButton></div></form></Modal>
  </>
}
