import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  BookOpen,
  CheckCheck,
  Trash2,
  Sparkles,
  CalendarClock,
  Megaphone,
  ShieldCheck,
} from 'lucide-react'
import { useAppData } from '../../context/AppDataContext'
import { useToast } from '../../context/ToastContext'
import { Button } from '../../components/common/Button'
import { EmptyState } from '../../components/common/EmptyState'
import { ConfirmDialog } from '../../components/common/Modal'

const TYPE_ICONS = {
  resource: BookOpen,
  challenge: Sparkles,
  approval: ShieldCheck,
  reminder: CalendarClock,
  announcement: Megaphone,
}

export function NotificationsPage() {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
  } = useAppData()
  const { showToast } = useToast()

  const [filter, setFilter] = useState('all')
  const [confirmClear, setConfirmClear] = useState(false)

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Notifications Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Stay updated on new uploads, peer approvals, daily challenges, and study reminders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={unreadNotificationsCount === 0}
            onClick={() => {
              markAllNotificationsRead()
              showToast({ type: 'success', title: 'All caught up!' })
            }}
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={notifications.length === 0}
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 className="h-4 w-4 text-rose-500" /> Clear all
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            filter === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            filter === 'unread'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          Unread ({unreadNotificationsCount})
        </button>
      </div>

      {visible.length > 0 ? (
        <div className="space-y-3">
          {visible.map((item) => {
            const Icon = TYPE_ICONS[item.type] || Bell
            return (
              <div
                key={item.id}
                className={`surface-card p-4 sm:p-5 flex items-start justify-between gap-4 ${
                  !item.read ? 'border-l-4 border-l-indigo-600' : ''
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      !item.read
                        ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      {!item.read && (
                        <span className="h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.message}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                      <span>{item.timestamp}</span>
                      {item.link && (
                        <Link
                          to={item.link}
                          onClick={() => markNotificationRead(item.id)}
                          className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Open →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(item.id)}
                    className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                  >
                    Mark read
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title="No notifications to show"
          description="You’re completely caught up on resource uploads, study reminders, and announcements."
        />
      )}

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clearNotifications()
          showToast({ type: 'info', title: 'Notifications Cleared' })
        }}
        title="Clear all notifications?"
        message="This will remove all items from your notification center."
        confirmText="Clear All"
      />
    </div>
  )
}
