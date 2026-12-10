import { useEffect, useState } from 'react'
import { BarChart3, ClipboardList, AlertTriangle, ClipboardCheck, ShieldCheck, CheckSquare, FolderOpen, Mail, RefreshCw, Download } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, ErrorMessage, LoadingState, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { getOperationalSummary, type OperationalSummary } from '../../services/reports/reportService'

const emptySummary: OperationalSummary = {
  instructions: 0,
  incidents: 0,
  surveys: 0,
  recoveries: 0,
  tasks: 0,
  openTasks: 0,
  documents: 0,
  communications: 0,
}

export default function ReportsPage() {
  const [summary, setSummary] = useState<OperationalSummary>(emptySummary)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setSummary(await getOperationalSummary())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load report summary.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const cards = [
    { label: 'Instructions', value: summary.instructions, icon: ClipboardList, description: 'Received appointment records' },
    { label: 'Incidents', value: summary.incidents, icon: AlertTriangle, description: 'Operational incident records' },
    { label: 'Surveys', value: summary.surveys, icon: ClipboardCheck, description: 'Independent survey assignments' },
    { label: 'Recoveries', value: summary.recoveries, icon: ShieldCheck, description: 'Independent recovery assignments' },
    { label: 'Open tasks', value: summary.openTasks, icon: CheckSquare, description: 'Tasks not marked completed' },
    { label: 'Documents', value: summary.documents, icon: FolderOpen, description: 'Document register records' },
    { label: 'Correspondence', value: summary.communications, icon: Mail, description: 'Communication records' },
  ]

  return <>
    <PageHeader title="Reports" description="Operational reporting and export tools" breadcrumbs={[{ label: 'Axionix' }, { label: 'Reports' }]}
      actions={<SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton>} />

    {loading ? <LoadingState message="Loading operational reports…" /> : error ? <Card className="p-5"><ErrorMessage message={error} /></Card> : <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => { const Icon = card.icon; return <Card key={card.label} className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{card.label}</p><p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{card.value}</p></div><div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-600"><Icon size={18} /></div></div><p className="mt-3 text-xs text-slate-400">{card.description}</p></Card> })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5">
          <div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-slate-900">Operational activity</p><p className="mt-1 text-xs text-slate-500">Live record counts available through RLS-accessible tables</p></div><BarChart3 size={20} className="text-slate-400" /></div>
          <div className="mt-6 space-y-4">
            {cards.slice(0, 5).map((card) => { const max = Math.max(...cards.slice(0, 5).map((item) => item.value), 1); const width = Math.max(card.value === 0 ? 0 : 8, (card.value / max) * 100); return <div key={card.label}><div className="mb-1 flex justify-between text-xs"><span className="font-medium text-slate-600">{card.label}</span><span className="text-slate-500">{card.value}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: `${width}%` }} /></div></div> })}
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-sm font-semibold text-slate-900">Exports</p>
          <p className="mt-1 text-xs text-slate-500">Verified report exports require report-specific data queries.</p>
          <div className="mt-4 space-y-2">
            {['Instructions report', 'Survey register', 'Recovery register', 'Finance summary'].map((label) => <button key={label} disabled title="Export definition is not yet connected" className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-left text-sm text-slate-400"><span>{label}</span><Download size={15} /></button>)}
          </div>
          <div className="mt-4"><StatusBadge tone="amber">Exports pending</StatusBadge></div>
        </Card>
      </div>
    </>}
  </>
}
