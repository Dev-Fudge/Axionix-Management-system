export interface EmployeeAccount {
  id: string
  employee_number: string | null
  first_name: string
  last_name: string
  email: string
  phone: string | null
  job_title: string | null
  department: string | null
  employment_status: string
}

export interface UserAccount {
  id: string
  employee_id: string
  auth_user_id: string
  is_active: boolean
}

export interface RoleRecord {
  id: string
  name: string
  description: string | null
  is_system_role: boolean | null
}

export interface PermissionRecord {
  id: string
  permission_key: string
  description: string | null
}

export interface EmployeeRoleRecord {
  id: string
  employee_id: string
  role_id: string
}

export interface EmployeePermissionRecord {
  id: string
  employee_id: string
  permission_id: string
  granted: boolean
}
