import { supabase } from '../../lib/supabaseClient'
import type { NotificationRecord } from '../../types/notifications'

export async function getNotifications(unreadOnly = false) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc('get_my_notifications', { p_limit: 50, p_unread_only: unreadOnly })
  if (error) throw error
  return (data ?? []) as NotificationRecord[]
}
export async function getUnreadCount() {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc('get_unread_notification_count')
  if (error) throw error
  return typeof data === 'number' ? data : Number(data ?? 0)
}
export async function markNotificationRead(id: string) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('mark_notification_read', { p_notification_id: id })
  if (error) throw error
}
export async function markAllNotificationsRead() {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.rpc('mark_all_notifications_read')
  if (error) throw error
}
