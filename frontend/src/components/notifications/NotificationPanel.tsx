import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCheck } from 'lucide-react'
import type { NotificationRecord } from '../../types/notifications'
import { getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead } from '../../services/notifications/notificationService'
import { safeActionUrl } from '../../utils/notificationNavigation'

export default function NotificationPanel({ onClose, onCountChange }: { onClose: () => void; onCountChange: (n: number) => void }) {
  const [items, setItems] = useState<NotificationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rows, count] = await Promise.all([getNotifications(false), getUnreadCount()])
      setItems(rows)
      onCountChange(count)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => void load())
  }, [])

  const mark = async (id: string) => {
    await markNotificationRead(id)
    await load()
  }

  const markAll = async () => {
    await markAllNotificationsRead()
    await load()
  }

  return (
    <div className="absolute right-0 mt-2 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="font-semibold text-slate-900">Notifications</h2>
        <button onClick={() => void markAll()} className="flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
          <CheckCheck size={15} />Mark all read
        </button>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {loading ? (
          <p className="p-6 text-center text-sm text-slate-500">Loading notifications…</p>
        ) : error ? (
          <p className="p-4 text-sm text-red-600">{error}</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">You’re all caught up.</p>
        ) : (
          items.map((notification) => {
            const read = Boolean(notification.is_read ?? notification.read)
            const safe = safeActionUrl(typeof notification.action_url === 'string' ? notification.action_url : undefined)
            return (
              <button
                key={notification.id}
                onClick={async () => {
                  if (!read) await mark(notification.id)
                  if (safe) {
                    onClose()
                    navigate(safe)
                  }
                }}
                className={`block w-full border-b px-4 py-3 text-left hover:bg-slate-50 ${read ? 'opacity-65' : 'bg-teal-50/40'}`}
              >
                <div className="flex gap-3">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${read ? 'bg-slate-300' : 'bg-teal-600'}`} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{String(notification.title ?? notification.message ?? notification.body ?? 'Notification')}</p>
                    {notification.created_at && <p className="mt-1 text-xs text-slate-400">{new Date(String(notification.created_at)).toLocaleString()}</p>}
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
