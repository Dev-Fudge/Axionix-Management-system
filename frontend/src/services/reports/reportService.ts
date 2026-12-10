import { supabase } from '../../lib/supabaseClient'

const missing = 'Supabase is not configured.'

export interface OperationalSummary {
  instructions: number
  incidents: number
  surveys: number
  recoveries: number
  tasks: number
  openTasks: number
  documents: number
  communications: number
}

async function countTable(table: string): Promise<number> {
  if (!supabase) throw new Error(missing)
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true })
  if (error) throw error
  return count ?? 0
}

async function countOpenTasks(): Promise<number> {
  if (!supabase) throw new Error(missing)
  const { count, error } = await supabase
    .from('tasks')
    .select('*', { count: 'exact', head: true })
    .neq('status', 'completed')
  if (error) throw error
  return count ?? 0
}

export async function getOperationalSummary(): Promise<OperationalSummary> {
  const results = await Promise.allSettled([
    countTable('instructions'),
    countTable('incidents'),
    countTable('survey_assignments'),
    countTable('recovery_assignments'),
    countTable('tasks'),
    countOpenTasks(),
    countTable('documents'),
    countTable('communications'),
  ])

  const value = (result: PromiseSettledResult<number>) => result.status === 'fulfilled' ? result.value : 0
  return {
    instructions: value(results[0]),
    incidents: value(results[1]),
    surveys: value(results[2]),
    recoveries: value(results[3]),
    tasks: value(results[4]),
    openTasks: value(results[5]),
    documents: value(results[6]),
    communications: value(results[7]),
  }
}
