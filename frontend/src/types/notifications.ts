export interface NotificationRecord {
  id: string
  title?: string
  message?: string
  body?: string
  priority?: string
  is_read?: boolean
  read?: boolean
  created_at?: string
  action_url?: string
  [key: string]: unknown
}
