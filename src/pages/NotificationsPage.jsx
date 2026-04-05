import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { EmptyState } from '../components/index'
import { timeAgo } from '../utils/helpers'
import toast from 'react-hot-toast'

const TYPE_ICONS = { request: '🤝', accepted: '✅', rejected: '❌', rating: '⭐', project: '📋' }

export default function NotificationsPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    fetchNotifications()

    const channel = supabase.channel('notif-page')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'notifications',
        filter: `user_id=eq.${profile.id}`
      }, payload => {
        setNotifications(prev => [payload.new, ...prev])
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [profile])

  async function fetchNotifications() {
    setLoading(true)
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
    setNotifications(data || [])
    setLoading(false)
  }

  async function markAllRead() {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', profile.id).eq('is_read', false)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    toast.success('All marked as read')
  }

  async function handleClick(notif) {
    if (!notif.is_read) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', notif.id)
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n))
    }
    const type = notif.type
    if (type === 'request' || type === 'accepted' || type === 'rejected') navigate('/requests')
    else if (type === 'project') navigate('/projects')
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
            {unreadCount > 0 && <p className="text-sm text-slate-500 mt-0.5">{unreadCount} unread</p>}
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-sm text-primary font-medium hover:underline">
              Mark all as read
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1,2,3,4].map(i => <div key={i} className="h-20 bg-white rounded-xl animate-pulse" />)}
          </div>
        ) : notifications.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-100">
            <EmptyState icon="🎉" title="You're all caught up!" message="No notifications yet. When you receive team requests or updates, they'll appear here." />
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(notif => (
              <button
                key={notif.id}
                onClick={() => handleClick(notif)}
                className={`w-full text-left flex items-start gap-4 p-4 rounded-xl border transition-all hover:shadow-sm ${
                  !notif.is_read
                    ? 'bg-blue-50 border-blue-200 border-l-4 border-l-primary'
                    : 'bg-white border-slate-100 hover:bg-slate-50'
                }`}
              >
                <span className="text-2xl flex-shrink-0 mt-0.5">{TYPE_ICONS[notif.type] || '📣'}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm font-semibold ${!notif.is_read ? 'text-slate-900' : 'text-slate-700'}`}>{notif.title}</p>
                    <span className="text-xs text-slate-400 flex-shrink-0">{timeAgo(notif.created_at)}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5">{notif.message}</p>
                </div>
                {!notif.is_read && <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-2" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
