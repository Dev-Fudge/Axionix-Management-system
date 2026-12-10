import { useEffect, useMemo, useState } from 'react'
import { RefreshCw, ShieldCheck, UserRound, KeyRound, Info } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, LoadingState, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { DataTable } from '../../components/common/DataTable'
import type { AdministrationProfile } from '../../services/admin/adminService'
import { getAdministrationProfile } from '../../services/admin/adminService'

const emptyProfile: AdministrationProfile = {
  account: null,
  employee: null,
  roles: [],
  overrides: [],
  permissions: [],
}

export default function AdministrationPage() {
  const [profile, setProfile] = useState<AdministrationProfile>(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'account' | 'roles' | 'permissions'>('account')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setProfile(await getAdministrationProfile())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load administration information.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const overrideMap = useMemo(
    () => new Map(profile.overrides.map((override) => [override.permission_id, override.granted])),
    [profile.overrides],
  )

  return <>
    <PageHeader title="Administration" description="Authenticated employee account, roles and permission visibility" breadcrumbs={[{ label: 'Axionix' }, { label: 'Administration' }]}
      actions={<SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton>} />

    {loading ? <LoadingState message="Loading administration information…" /> : error ? <Card className="p-5"><ErrorMessage message={error} /></Card> : !profile.account ? <EmptyState title="Employee account not mapped" description="The authenticated user is not mapped to an active user_accounts and employee record." /> : <>
      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setTab('account')} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${tab === 'account' ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}><UserRound size={16} />My account</button>
        <button onClick={() => setTab('roles')} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${tab === 'roles' ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}><ShieldCheck size={16} />Roles</button>
        <button onClick={() => setTab('permissions')} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${tab === 'permissions' ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}><KeyRound size={16} />Permissions</button>
      </div>

      {tab === 'account' ? <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-slate-900">Employee profile</p><p className="mt-1 text-xs text-slate-500">Resolved from user_accounts</p></div><StatusBadge tone={profile.account.is_active ? 'teal' : 'red'}>{profile.account.is_active ? 'Active account' : 'Inactive account'}</StatusBadge></div>
          {profile.employee ? <dl className="mt-5 grid gap-4 sm:grid-cols-2 text-sm"><div><dt className="text-xs text-slate-400">Name</dt><dd className="mt-1 font-semibold text-slate-900">{profile.employee.first_name} {profile.employee.last_name}</dd></div><div><dt className="text-xs text-slate-400">Employee number</dt><dd className="mt-1 font-semibold text-slate-900">{profile.employee.employee_number ?? '—'}</dd></div><div><dt className="text-xs text-slate-400">Email</dt><dd className="mt-1 font-semibold text-slate-900">{profile.employee.email}</dd></div><div><dt className="text-xs text-slate-400">Phone</dt><dd className="mt-1 font-semibold text-slate-900">{profile.employee.phone ?? '—'}</dd></div><div><dt className="text-xs text-slate-400">Job title</dt><dd className="mt-1 font-semibold text-slate-900">{profile.employee.job_title ?? '—'}</dd></div><div><dt className="text-xs text-slate-400">Department</dt><dd className="mt-1 font-semibold text-slate-900">{profile.employee.department ?? '—'}</dd></div></dl> : <p className="mt-5 text-sm text-slate-500">Employee profile record was not found.</p>}
        </Card>
        <Card className="p-5">
          <div className="flex items-start gap-3"><div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-600"><Info size={18} /></div><div><p className="text-sm font-semibold text-slate-900">Administration scope</p><p className="mt-1 text-sm leading-6 text-slate-500">This view is read-only. Role and permission changes must be made through verified Supabase administration workflows or database tools.</p></div></div>
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm"><p className="text-xs text-slate-400">Authentication user ID</p><p className="mt-1 break-all font-mono text-xs text-slate-700">{profile.account.auth_user_id}</p></div>
        </Card>
      </div> : tab === 'roles' ? <Card>
        {profile.roles.length === 0 ? <EmptyState title="No roles found" description="No roles are assigned to this employee account." /> : <DataTable headers={['Role', 'Description', 'Type']}>
          {profile.roles.map((role) => <tr key={role.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 font-semibold text-slate-900">{role.name}</td><td className="px-4 py-3 text-sm text-slate-700">{role.description ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone={role.is_system_role ? 'navy' : 'slate'}>{role.is_system_role ? 'System role' : 'Custom role'}</StatusBadge></td></tr>)}
        </DataTable>}
      </Card> : <Card>
        {profile.permissions.length === 0 ? <EmptyState title="No permission catalogue available" description="The permissions table returned no records for this account." /> : <DataTable headers={['Permission', 'Description', 'Override']}>
          {profile.permissions.map((permission) => { const override = overrideMap.get(permission.id); return <tr key={permission.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">{permission.permission_key}</td><td className="px-4 py-3 text-sm text-slate-700">{permission.description ?? '—'}</td><td className="px-4 py-3"><StatusBadge tone={override === true ? 'teal' : override === false ? 'red' : 'slate'}>{override === true ? 'Granted override' : override === false ? 'Denied override' : 'Role-derived'}</StatusBadge></td></tr> })}
        </DataTable>}
      </Card>}
    </>}
  </>
}
