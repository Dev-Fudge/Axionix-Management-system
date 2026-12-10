import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, BarChart3, CheckSquare, ClipboardCheck, ClipboardList, FolderOpen, Mail, RefreshCw, ShieldCheck } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, ErrorMessage, LoadingState, SecondaryButton } from '../../components/common/Common'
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

export default function DashboardPage() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState<OperationalSummary>(emptySummary)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setSummary(await getOperationalSummary())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load dashboard information.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const cards = [
    { label: 'Instructions', value: summary.instructions, icon: ClipboardList, path: '/instructions', tone: 'bg-teal-50 text-teal-700' },
    { label: 'Incidents', value: summary.incidents, icon: AlertTriangle, path: '/incidents', tone: 'bg-amber-50 text-amber-700' },
    { label: 'Surveys', value: summary.surveys, icon: ClipboardCheck, path: '/surveys', tone: 'bg-sky-50 text-sky-700' },
    { label: 'Recoveries', value: summary.recoveries, icon: ShieldCheck, path: '/recoveries', tone: 'bg-violet-50 text-violet-700' },
  ]

  return <>
    <PageHeader
      title="Dashboard"
      description="Operational overview"
      breadcrumbs={[{ label: 'Axionix' }, { label: 'Dashboard' }]}
      actions={<SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton>}
    />

    {loading ? <LoadingState message="Loading operational overview…" /> : error ? <Card className="p-5"><ErrorMessage message={error} /></Card> : <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return <button key={card.label} onClick={() => navigate(card.path)} className="text-left"><Card className="p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{card.label}</p><p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{card.value}</p></div><div className={`grid h-10 w-10 place-items-center rounded-lg ${card.tone}`}><Icon size={19} /></div></div></Card></button>
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-slate-900">Operational activity</p><p className="mt-1 text-xs text-slate-500">Live records from RLS-accessible Axionix tables</p></div><BarChart3 size={20} className="text-slate-400" /></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <button onClick={() => navigate('/tasks')} className="rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50">
              <CheckSquare size={18} className="text-slate-500" />
              <p className="mt-3 text-xs text-slate-500">Open tasks</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">{summary.openTasks}</p>
            </button>
            <button onClick={() => navigate('/documents')} className="rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50">
              <FolderOpen size={18} className="text-slate-500" />
              <p className="mt-3 text-xs text-slate-500">Documents</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">{summary.documents}</p>
            </button>
            <button onClick={() => navigate('/communications')} className="rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50">
              <Mail size={18} className="text-slate-500" />
              <p className="mt-3 text-xs text-slate-500">Correspondence</p>
              <p className="mt-1 text-2xl font-semibold text-slate-950">{summary.communications}</p>
            </button>
          </div>
        </Card>
        <Card className="p-5"><p className="text-sm font-semibold text-slate-900">Quick access</p>
          <div className="mt-4 space-y-2">
            <button onClick={() => navigate('/instructions')} className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
              <span>View instructions</span>
              <span className="text-slate-400">→</span>
            </button>
            <button onClick={() => navigate('/tasks')} className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
              <span>View tasks</span>
              <span className="text-slate-400">→</span>
            </button>
            <button onClick={() => navigate('/reports')} className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
              <span>Open reports</span>
              <span className="text-slate-400">→</span>
            </button>
          </div>
        </Card>
      </div>
    </>}
  </>
}
