import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Plus, RefreshCw, CheckCircle2, Clock3, Circle } from 'lucide-react'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, ErrorMessage, FormField, LoadingState, PrimaryButton, SearchInput, SecondaryButton, StatusBadge } from '../../components/common/Common'
import { Modal } from '../../components/common/Overlays'
import type { TaskEmployeeOption, TaskRecord } from '../../types/tasks'
import { createTask, getCurrentTaskEmployee, getTaskEmployees, getTasks, updateTaskStatus } from '../../services/tasks/taskService'

function statusTone(status: string | null) {
  const value = status?.toLowerCase() ?? 'pending'
  if (value.includes('complete')) return 'teal' as const
  if (value.includes('cancel')) return 'red' as const
  if (value.includes('progress')) return 'amber' as const
  return 'slate' as const
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskRecord[]>([])
  const [employees, setEmployees] = useState<TaskEmployeeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [open, setOpen] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [priority, setPriority] = useState('normal')
  const [dueDate, setDueDate] = useState('')
  const [category, setCategory] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [reminderAt, setReminderAt] = useState('')
  const [awaitingFrom, setAwaitingFrom] = useState('')
  const [currentEmployee, setCurrentEmployee] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [taskRows, employeeRows, employeeId] = await Promise.all([getTasks(), getTaskEmployees(), getCurrentTaskEmployee()])
      setTasks(taskRows)
      setEmployees(employeeRows)
      setCurrentEmployee(employeeId)
      if (employeeId) setAssignedTo((value) => value || employeeId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load tasks.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { Promise.resolve().then(() => void load()) }, [])

  const employeeMap = useMemo(() => new Map(employees.map((employee) => [employee.id, employee])), [employees])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return tasks.filter((task) => {
      const matchesSearch = !term || [task.task_ref, task.title, task.description, task.category, task.awaiting_information_from, task.status]
        .some((value) => value?.toLowerCase().includes(term))
      const matchesStatus = statusFilter === 'all' ||
        (statusFilter === 'open' && task.status !== 'completed') ||
        task.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [tasks, search, statusFilter])

  const reset = () => {
    setTitle('')
    setDescription('')
    setAssignedTo(currentEmployee ?? '')
    setPriority('normal')
    setDueDate('')
    setCategory('')
    setFollowUpDate('')
    setReminderAt('')
    setAwaitingFrom('')
    setCreateError(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setCreateError(null)
    try {
      await createTask({
        title: title.trim(),
        description: description.trim() || null,
        assigned_to: assignedTo || null,
        created_by: currentEmployee,
        priority: priority || null,
        due_date: dueDate || null,
        status: 'pending',
        category: category || null,
        follow_up_date: followUpDate || null,
        reminder_at: reminderAt ? new Date(reminderAt).toISOString() : null,
        awaiting_information_from: awaitingFrom.trim() || null,
      })
      reset()
      setOpen(false)
      await load()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'Unable to create the task.')
    } finally {
      setSubmitting(false)
    }
  }

  const changeStatus = async (taskId: string, status: string) => {
    try {
      await updateTaskStatus(taskId, status, currentEmployee)
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update the task.')
    }
  }

  const counts = useMemo(() => ({
    open: tasks.filter((task) => task.status !== 'completed').length,
    inProgress: tasks.filter((task) => task.status?.toLowerCase().includes('progress')).length,
    completed: tasks.filter((task) => task.status === 'completed').length,
  }), [tasks])

  return <>
    <PageHeader title="Tasks" description="Operational tasks, reminders and follow-ups" breadcrumbs={[{ label: 'Axionix' }, { label: 'Tasks' }]}
      actions={<><SecondaryButton onClick={() => void load()}><RefreshCw size={16} />Refresh</SecondaryButton><PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New task</PrimaryButton></>} />

    <div className="mb-4 grid gap-3 sm:grid-cols-3">
      <Card className="flex items-center gap-3 p-4"><div className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100 text-slate-600"><Circle size={17} /></div><div><p className="text-xs text-slate-500">Open tasks</p><p className="text-xl font-semibold text-slate-900">{counts.open}</p></div></Card>
      <Card className="flex items-center gap-3 p-4"><div className="grid h-9 w-9 place-items-center rounded-lg bg-amber-50 text-amber-700"><Clock3 size={17} /></div><div><p className="text-xs text-slate-500">In progress</p><p className="text-xl font-semibold text-slate-900">{counts.inProgress}</p></div></Card>
      <Card className="flex items-center gap-3 p-4"><div className="grid h-9 w-9 place-items-center rounded-lg bg-teal-50 text-teal-700"><CheckCircle2 size={17} /></div><div><p className="text-xs text-slate-500">Completed</p><p className="text-xl font-semibold text-slate-900">{counts.completed}</p></div></Card>
    </div>

    <Card>
      <div className="border-b border-slate-200 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full max-w-md"><SearchInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks" /></div>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-lg border border-slate-300 px-3 text-sm"><option value="all">All statuses</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select>
        </div>
      </div>
      {loading ? <LoadingState message="Loading tasks…" /> : error ? <div className="p-5"><ErrorMessage message={error} /></div> : tasks.length === 0 ? <EmptyState title="No tasks found" description="Create a task and assign it to an employee." action={<PrimaryButton onClick={() => setOpen(true)}><Plus size={16} />New task</PrimaryButton>} /> : filtered.length === 0 ? <EmptyState title="No matching tasks" description="Adjust the search or status filter." /> : (
        <div className="divide-y divide-slate-100">
          {filtered.map((task) => {
            const assignee = task.assigned_to ? employeeMap.get(task.assigned_to) : null
            const overdue = task.due_date && task.status !== 'completed' && new Date(`${task.due_date}T23:59:59`) < new Date()
            return <div key={task.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:px-5">
              <button aria-label={task.status === 'completed' ? 'Reopen task' : 'Complete task'} onClick={() => void changeStatus(task.id, task.status === 'completed' ? 'pending' : 'completed')} className={`grid h-9 w-9 place-items-center rounded-full border ${task.status === 'completed' ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 text-slate-300 hover:border-teal-600 hover:text-teal-600'}`}><CheckCircle2 size={18} /></button>
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className={`font-semibold ${task.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{task.title}</p><StatusBadge tone={statusTone(task.status)}>{task.status ?? 'pending'}</StatusBadge>{task.priority && task.priority !== 'normal' && <StatusBadge tone={task.priority === 'urgent' ? 'red' : 'amber'}>{task.priority}</StatusBadge>}</div>{task.description && <p className="mt-1 truncate text-sm text-slate-500">{task.description}</p>}<div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500"><span>{assignee ? `Assigned to ${assignee.first_name} ${assignee.last_name}` : 'Unassigned'}</span>{task.category && <span>Category: {task.category}</span>}</div></div>
              <div className="text-left sm:text-right"><p className={`text-sm font-medium ${overdue ? 'text-red-600' : 'text-slate-700'}`}>{task.due_date ? new Date(`${task.due_date}T00:00:00`).toLocaleDateString() : 'No due date'}</p>{task.follow_up_date && <p className="mt-1 text-xs text-slate-400">Follow-up {new Date(`${task.follow_up_date}T00:00:00`).toLocaleDateString()}</p>}</div>
            </div>
          })}
        </div>
      )}
    </Card>

    <Modal open={open} title="New task" onClose={() => !submitting && setOpen(false)}>
      <form onSubmit={submit} className="space-y-4">
        {createError && <ErrorMessage message={createError} />}
        <FormField label="Task title *"><input required value={title} onChange={(event) => setTitle(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        <FormField label="Description"><textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></FormField>
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Assigned to"><select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Unassigned</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.first_name} {employee.last_name}</option>)}</select></FormField><FormField label="Priority"><select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></FormField></div>
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Due date"><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Follow-up date"><input type="date" value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div>
        <div className="grid gap-4 sm:grid-cols-2"><FormField label="Category"><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Survey, recovery, finance…" className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField><FormField label="Reminder"><input type="datetime-local" value={reminderAt} onChange={(event) => setReminderAt(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField></div>
        <FormField label="Awaiting information from"><input value={awaitingFrom} onChange={(event) => setAwaitingFrom(event.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></FormField>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><SecondaryButton type="button" onClick={() => setOpen(false)} disabled={submitting}>Cancel</SecondaryButton><PrimaryButton type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create task'}</PrimaryButton></div>
      </form>
    </Modal>
  </>
}
