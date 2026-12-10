import { useEffect, useMemo, useState, type FormEvent, type ChangeEvent } from 'react'
import { RefreshCw, Upload } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, FormField, LoadingState, PrimaryButton, SearchInput, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { DataTable } from '../../components/common/DataTable'
import { Modal } from '../../components/common/Overlays'
import type { DocumentLinkOption, DocumentRecord, ResolvedDocumentLink } from '../../types/documents'
import { createDocumentLink, getDocumentLinkOptions, getDocuments, getResolvedDocumentLinks, uploadDocument } from '../../services/documents/documentService'

function formatSize(bytes: number | null) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [links, setLinks] = useState<Record<string, ResolvedDocumentLink[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [originalDate, setOriginalDate] = useState('')
  const [restricted, setRestricted] = useState(false)
  const [recordType, setRecordType] = useState('')
  const [recordId, setRecordId] = useState('')
  const [recordOptions, setRecordOptions] = useState<DocumentLinkOption[]>([])
  const [linkDescription, setLinkDescription] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await getDocuments()
      setDocuments(rows)
      setLinks(await getResolvedDocumentLinks(rows.map((document) => document.id)))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return documents
    return documents.filter((document) => [document.document_ref, document.document_title, document.original_filename, document.category, document.document_status]
      .some((value) => value?.toLowerCase().includes(term)) ||
      (links[document.id] ?? []).some((link) => `${link.record_type} ${link.label} ${link.link_description ?? ''}`.toLowerCase().includes(term))
    )
  }, [documents, links, search])

  const handleUpload = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedFile) {
      setUploadError('Select a file to upload.')
      return
    }
    setUploading(true)
    setUploadError(null)
    try {
      const uploadedDocument = await uploadDocument({
        file: selectedFile,
        title: title.trim() || selectedFile.name,
        description: description.trim() || null,
        category: category.trim() || null,
        originalDocumentDate: originalDate || null,
        isRestricted: restricted,
      })
      if (recordType && recordId) {
        await createDocumentLink({
          documentId: uploadedDocument.id,
          recordType,
          recordId,
          description: linkDescription.trim() || null,
        })
      }
      setSelectedFile(null)
      setTitle('')
      setDescription('')
      setCategory('')
      setOriginalDate('')
      setRestricted(false)
      setRecordType('')
      setRecordId('')
      setRecordOptions([])
      setLinkDescription('')
      setUploadOpen(false)
      await load()
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : 'Unable to upload the document.')
    } finally {
      setUploading(false)
    }
  }

  const handleRecordTypeChange = async (nextType: string) => {
    setRecordType(nextType)
    setRecordId('')
    setRecordOptions([])
    if (!nextType) return
    try {
      setRecordOptions(await getDocumentLinkOptions(nextType))
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : 'Unable to load related records.')
    }
  }

  return <>
    <PageHeader title="Documents" description="Business records and supporting documents" breadcrumbs={[{ label: 'Axionix' }, { label: 'Documents' }]}
      actions={<><SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton><PrimaryButton onClick={() => setUploadOpen(true)}><Upload size={16} />Upload document</PrimaryButton></>} />
    <Card>
      <div className="border-b border-slate-200 p-4"><div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search documents" /></div></div>
      {loading ? <LoadingState message="Loading documents…" /> : error ? <div className="p-5"><ErrorMessage message={error} /></div> : documents.length === 0 ? <EmptyState title="No documents found" description="No active documents are available in the document register." /> : <DataTable headers={['Document', 'Reference', 'Category', 'Related records', 'Date', 'Size', 'Status']}>
        {filtered.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">No documents match your search.</td></tr> : filtered.map((document) => <tr key={document.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
          <td className="px-4 py-3"><p className="font-semibold text-slate-900">{document.document_title ?? document.original_filename}</p>{document.document_title && <p className="mt-0.5 text-xs text-slate-500">{document.original_filename}</p>}</td>
          <td className="px-4 py-3 text-sm text-slate-700">{document.document_ref ?? '—'}</td>
          <td className="px-4 py-3 text-sm text-slate-700">{document.category ?? '—'}</td>
          <td className="px-4 py-3">
            {(links[document.id] ?? []).length === 0 ? <span className="text-xs text-slate-400">No linked records</span> : <div className="flex max-w-xs flex-wrap gap-1">{(links[document.id] ?? []).map((link) => <span key={link.id} title={link.link_description ?? undefined} className="inline-flex rounded-full bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-700"><span className="mr-1 capitalize text-teal-900">{link.record_type}:</span>{link.label}</span>)}</div>}
          </td>
          <td className="px-4 py-3 text-sm text-slate-700">{document.original_document_date ? new Date(`${document.original_document_date}T00:00:00`).toLocaleDateString() : '—'}</td>
          <td className="px-4 py-3 text-sm text-slate-700">{formatSize(document.file_size)}</td>
          <td className="px-4 py-3"><StatusBadge tone={document.is_restricted ? 'red' : 'slate'}>{document.document_status ?? 'Register'}</StatusBadge></td>
        </tr>)}
      </DataTable>}
    </Card>
    <Modal open={uploadOpen} title="Upload document" onClose={() => !uploading && setUploadOpen(false)}>
      <form onSubmit={handleUpload} className="space-y-4">
        <h2 className="sr-only">Upload Document</h2>
        {uploadError && <ErrorMessage message={uploadError} />}
        <FormField label="File *">
          <input type="file" required accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.jpg,.jpeg,.png" onChange={(event: ChangeEvent<HTMLInputElement>) => setSelectedFile(event.target.files?.[0] ?? null)} className="block h-10 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </FormField>
        <FormField label="Title">
          <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Defaults to filename" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </FormField>
        <FormField label="Description">
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" rows={3} />
        </FormField>
        <FormField label="Category">
          <input type="text" value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </FormField>
        <FormField label="Original document date">
          <input type="date" value={originalDate} onChange={(event) => setOriginalDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </FormField>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={restricted} onChange={(event) => setRestricted(event.target.checked)} />
          Restricted document
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Related record type">
            <select value={recordType} onChange={(event) => void handleRecordTypeChange(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm">
              <option value="">No related record</option>
              <option value="instruction">Instruction</option>
              <option value="incident">Incident</option>
              <option value="survey">Survey</option>
              <option value="recovery">Recovery</option>
              <option value="organisation">Organisation</option>
              <option value="contact">Contact</option>
              <option value="task">Task</option>
            </select>
          </FormField>
          <FormField label="Related record">
            <select value={recordId} onChange={(event) => setRecordId(event.target.value)} disabled={!recordType} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm disabled:bg-slate-100">
              <option value="">Select record</option>
              {recordOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </FormField>
        </div>
        <FormField label="Link description">
          <input value={linkDescription} onChange={(event) => setLinkDescription(event.target.value)} placeholder="For example: Supporting correspondence or final report" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" />
        </FormField>
        <div className="flex justify-end gap-2">
          <SecondaryButton type="button" onClick={() => setUploadOpen(false)} disabled={uploading}>Cancel</SecondaryButton>
          <PrimaryButton type="submit" disabled={uploading}>{uploading ? 'Uploading…' : 'Upload document'}</PrimaryButton>
        </div>
      </form>
    </Modal>
  </>
}
