import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageParts'
import { Card, EmptyState, LoadingState, ErrorMessage, StatusBadge, PrimaryButton } from '../../components/common/Common'
import type { NotificationRecord } from '../../types/notifications'
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/notifications/notificationService'
import { safeActionUrl } from '../../utils/notificationNavigation'

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await getNotifications(false))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => void load())
  }, [])

  const markAll = async () => {
    try {
      await markAllNotificationsRead()
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update notifications.')
    }
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Review operational alerts and updates"
        breadcrumbs={[{ label: 'Axionix' }, { label: 'Notifications' }]}
        actions={<PrimaryButton onClick={() => void markAll()}>Mark all as read</PrimaryButton>}
      />
      <Card>
        {loading ? <LoadingState /> : error ? (
          <div className="p-5"><ErrorMessage message={error} /></div>
        ) : items.length === 0 ? (
          <EmptyState title="No notifications" description="You have no notifications from the Axionix notification system." />
        ) : (
          <div>
            {items.map((notification) => {
              const read = Boolean(notification.is_read ?? notification.read)
              const safe = safeActionUrl(typeof notification.action_url === 'string' ? notification.action_url : undefined)
              return (
                <button
                  key={notification.id}
                  onClick={async () => {
                    if (!read) await markNotificationRead(notification.id)
                    await load()
                    if (safe) navigate(safe)
                  }}
                  className="flex w-full items-start gap-3 border-b px-5 py-4 text-left last:border-0 hover:bg-slate-50"
                >
                  <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${read ? 'bg-slate-300' : 'bg-teal-600'}`} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900">{String(notification.title ?? notification.message ?? notification.body ?? 'Notification')}</p>
                      {notification.priority && <StatusBadge tone={String(notification.priority).toLowerCase() === 'high' ? 'red' : 'amber'}>{String(notification.priority)}</StatusBadge>}
                    </div>
                    {notification.created_at && <p className="mt-1 text-xs text-slate-500">{new Date(String(notification.created_at)).toLocaleString()}</p>}
                  </div>
                  <StatusBadge tone={read ? 'slate' : 'teal'}>{read ? 'Read' : 'Unread'}</StatusBadge>
                </button>
              )
            })}
          </div>
        )}
      </Card>
    </>
  )
}
