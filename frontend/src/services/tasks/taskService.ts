import { supabase } from '../../lib/supabaseClient'
import type { CreateTaskInput, TaskEmployeeOption, TaskRecord } from '../../types/tasks'

const missing = 'Supabase is not configured.'

export async function getTasks(): Promise<TaskRecord[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .is('archived_at', null)
    .order('due_date', { ascending: true, nullsFirst: false })
  if (error) throw error
  return (data ?? []) as TaskRecord[]
}

export async function getTaskEmployees(): Promise<TaskEmployeeOption[]> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('employees')
    .select('id,first_name,last_name,employment_status')
    .order('first_name')
  if (error) throw error
  return ((data ?? []) as TaskEmployeeOption[]).filter(
    (employee) => employee.employment_status?.toLowerCase() === 'active',
  )
}

export async function getCurrentTaskEmployee(): Promise<string | null> {
  if (!supabase) throw new Error(missing)
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return null
  const { data, error } = await supabase
    .from('user_accounts')
    .select('employee_id')
    .eq('auth_user_id', auth.user.id)
    .eq('is_active', true)
    .maybeSingle()
  if (error) throw error
  return data?.employee_id ?? null
}

export async function createTask(input: CreateTaskInput): Promise<TaskRecord> {
  if (!supabase) throw new Error(missing)
  const { data, error } = await supabase
    .from('tasks')
    .insert(input)
    .select('*')
    .single()
  if (error) {
    const details = 'details' in error && typeof error.details === 'string' ? ` ${error.details}` : ''
    throw new Error(`${error.message}${details}`)
  }
  return data as TaskRecord
}

export async function updateTaskStatus(taskId: string, status: string, employeeId: string | null): Promise<TaskRecord> {
  if (!supabase) throw new Error(missing)
  const completed = status === 'completed'
  const { data, error } = await supabase
    .from('tasks')
    .update({
      status,
      completed_at: completed ? new Date().toISOString() : null,
      completed_by: completed ? employeeId : null,
    })
    .eq('id', taskId)
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return data as TaskRecord
}
