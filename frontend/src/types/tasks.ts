export interface TaskRecord {
  id: string
  task_ref: string | null
  title: string
  description: string | null
  assigned_to: string | null
  created_by: string | null
  priority: string | null
  due_date: string | null
  status: string | null
  completed_at: string | null
  created_at: string | null
  updated_at: string | null
  category: string | null
  follow_up_date: string | null
  reminder_at: string | null
  completed_by: string | null
  awaiting_information_from: string | null
  started_at: string | null
}

export interface TaskEmployeeOption {
  id: string
  first_name: string
  last_name: string
  employment_status: string
}

export interface CreateTaskInput {
  title: string
  description: string | null
  assigned_to: string | null
  created_by: string | null
  priority: string | null
  due_date: string | null
  status: string | null
  category: string | null
  follow_up_date: string | null
  reminder_at: string | null
  awaiting_information_from: string | null
}
