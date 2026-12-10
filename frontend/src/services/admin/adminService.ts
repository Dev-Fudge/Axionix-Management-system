import { supabase } from '../../lib/supabaseClient'
import type {
  EmployeeAccount,
  EmployeePermissionRecord,
  EmployeeRoleRecord,
  PermissionRecord,
  RoleRecord,
  UserAccount,
} from '../../types/admin'

const missing = 'Supabase is not configured.'

export interface AdministrationProfile {
  account: UserAccount | null
  employee: EmployeeAccount | null
  roles: RoleRecord[]
  overrides: EmployeePermissionRecord[]
  permissions: PermissionRecord[]
}

export async function getAdministrationProfile(): Promise<AdministrationProfile> {
  if (!supabase) throw new Error(missing)

  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('No authenticated user found.')

  const { data: account, error: accountError } = await supabase
    .from('user_accounts')
    .select('*')
    .eq('auth_user_id', auth.user.id)
    .maybeSingle()
  if (accountError) throw accountError

  const typedAccount = (account ?? null) as UserAccount | null
  if (!typedAccount) {
    return { account: null, employee: null, roles: [], overrides: [], permissions: [] }
  }

  const [employeeResult, roleLinkResult, overrideResult, permissionResult] = await Promise.allSettled([
    supabase.from('employees').select('*').eq('id', typedAccount.employee_id).maybeSingle(),
    supabase.from('employee_roles').select('*').eq('employee_id', typedAccount.employee_id),
    supabase.from('employee_permissions').select('*').eq('employee_id', typedAccount.employee_id),
    supabase.from('permissions').select('*').order('permission_key'),
  ])

  let employee: EmployeeAccount | null = null
  if (employeeResult.status === 'fulfilled') {
    if (employeeResult.value.error) throw employeeResult.value.error
    employee = (employeeResult.value.data ?? null) as EmployeeAccount | null
  }

  let roleLinks: EmployeeRoleRecord[] = []
  if (roleLinkResult.status === 'fulfilled') {
    if (roleLinkResult.value.error) throw roleLinkResult.value.error
    roleLinks = (roleLinkResult.value.data ?? []) as EmployeeRoleRecord[]
  }

  let overrides: EmployeePermissionRecord[] = []
  if (overrideResult.status === 'fulfilled') {
    if (overrideResult.value.error) throw overrideResult.value.error
    overrides = (overrideResult.value.data ?? []) as EmployeePermissionRecord[]
  }

  let permissions: PermissionRecord[] = []
  if (permissionResult.status === 'fulfilled') {
    if (permissionResult.value.error) throw permissionResult.value.error
    permissions = (permissionResult.value.data ?? []) as PermissionRecord[]
  }

  let roles: RoleRecord[] = []
  if (roleLinks.length > 0) {
    const roleIds = roleLinks.map((link) => link.role_id)
    const { data, error } = await supabase.from('roles').select('*').in('id', roleIds)
    if (error) throw error
    roles = (data ?? []) as RoleRecord[]
  }

  return { account: typedAccount, employee, roles, overrides, permissions }
}
