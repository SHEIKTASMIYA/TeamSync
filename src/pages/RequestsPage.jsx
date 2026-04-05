import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { InitialsAvatar, SkillChip, EmptyState } from '../components/index'
import { calculateMatch, timeAgo } from '../utils/helpers'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-600',
}

export default function RequestsPage() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('received')
  const [received, setReceived] = useState([])
  const [sent, setSent] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile) fetchAll()
  }, [profile])

  async function fetchAll() {
    setLoading(true)
    const [recv, sentReqs] = await Promise.all([
      supabase.from('team_requests')
        .select('*, sender:profiles!team_requests_from_profile_id_fkey(*), project:projects(title, id)')
        .eq('to_profile_id', profile.id)
        .order('created_at', { ascending: false }),
      supabase.from('team_requests')
        .select('*, recipient:profiles!team_requests_to_profile_id_fkey(*), project:projects(title, id)')
        .eq('from_profile_id', profile.id)
        .order('created_at', { ascending: false }),
    ])
    setReceived(recv.data || [])
    setSent(sentReqs.data || [])
    setLoading(false)
  }

  async function handleAction(req, action) {
    if (action === 'withdraw') {
      await supabase.from('team_requests').delete().eq('id', req.id)
      toast.success('Request withdrawn')
      fetchAll()
      return
    }

    const status = action === 'accept' ? 'accepted' : 'rejected'
    await supabase.from('team_requests').update({ status }).eq('id', req.id)

    if (action === 'accept' && req.project_id) {
      const { data: proj } = await supabase.from('projects').select('slots_remaining').eq('id', req.project_id).single()
      if (proj) await supabase.from('projects').update({ slots_remaining: Math.max(0, proj.slots_remaining - 1) }).eq('id', req.project_id)
    }

    await supabase.from('notifications').insert({
      user_id: req.from_profile_id,
      title: action === 'accept' ? 'Request accepted! 🎉' : 'Request update',
      message: action === 'accept' ? 'Your collaboration request was accepted!' : 'Your collaboration request was not accepted.',
      type: action === 'accept' ? 'accepted' : 'rejected',
    })

    toast.success(action === 'accept' ? 'Request accepted!' : 'Request rejected')
    fetchAll()
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Requests</h1>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-6 w-fit">
          {[['received', '📬 Received', received.filter(r => r.status === 'pending').length],
            ['sent', '📤 Sent', 0]].map(([key, label, badge]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${tab === key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {label}
              {badge > 0 && <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">{badge}</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-40 bg-white rounded-xl animate-pulse" />)}</div>
        ) : tab === 'received' ? (
          received.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-slate-100">
              <EmptyState icon="📭" title="No requests received" message="When students send you team requests, they'll appear here." />
            </div>
          ) : (
            <div className="space-y-4">
              {received.map(req => (
                <ReceivedCard key={req.id} req={req} mySkills={profile.skills || []} onAction={handleAction} />
              ))}
            </div>
          )
        ) : (
          sent.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-slate-100">
              <EmptyState icon="📤" title="No requests sent" message="Start by finding teammates and sending collaboration requests." />
            </div>
          ) : (
            <div className="space-y-4">
              {sent.map(req => (
                <SentCard key={req.id} req={req} onWithdraw={() => handleAction(req, 'withdraw')} />
              ))}
            </div>
          )
        )}
      </div>
    </AppLayout>
  )
}

function ReceivedCard({ req, mySkills, onAction }) {
  const match = calculateMatch(mySkills, req.sender?.skills || [])
  const isPending = req.status === 'pending'
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
      <div className="flex items-start gap-4">
        <InitialsAvatar name={req.sender?.full_name} photoUrl={req.sender?.profile_photo_url} size={48} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <p className="font-semibold text-slate-800">{req.sender?.full_name}</p>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${match >= 70 ? 'bg-green-100 text-green-700' : match >= 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-500'}`}>{match}% match</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[req.status]}`}>{req.status}</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 mb-2">{req.sender?.branch} · Year {req.sender?.year} {req.project ? `· ${req.project.title}` : ''}</p>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {(req.sender?.skills || []).slice(0, 6).map(s => <SkillChip key={s} skill={s} />)}
          </div>
          <div className="bg-slate-50 rounded-xl p-3 mb-3">
            <p className="text-sm text-slate-700">{req.message}</p>
          </div>
          <p className="text-xs text-slate-400">{timeAgo(req.created_at)}</p>
        </div>
      </div>
      {isPending && (
        <div className="flex gap-3 mt-4">
          <button onClick={() => onAction(req, 'reject')} className="flex-1 py-2.5 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100">
            Reject
          </button>
          <button onClick={() => onAction(req, 'accept')} className="flex-1 py-2.5 bg-green-100 text-green-700 rounded-xl text-sm font-medium hover:bg-green-200">
            Accept
          </button>
        </div>
      )}
    </div>
  )
}

function SentCard({ req, onWithdraw }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
      <div className="flex items-start gap-4">
        <InitialsAvatar name={req.recipient?.full_name} photoUrl={req.recipient?.profile_photo_url} size={48} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <p className="font-semibold text-slate-800">To: {req.recipient?.full_name}</p>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_COLORS[req.status]}`}>{req.status}</span>
          </div>
          <p className="text-xs text-slate-500 mb-2">{req.recipient?.branch} {req.project ? `· ${req.project.title}` : ''}</p>
          <div className="bg-slate-50 rounded-xl p-3 mb-2">
            <p className="text-sm text-slate-700">{req.message}</p>
          </div>
          <p className="text-xs text-slate-400">{timeAgo(req.created_at)}</p>
        </div>
      </div>
      {req.status === 'pending' && (
        <div className="mt-4">
          <button onClick={onWithdraw} className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50">
            Withdraw Request
          </button>
        </div>
      )}
    </div>
  )
}
