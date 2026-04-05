import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { InitialsAvatar } from './index'

export default function SendRequestModal({ targetProfile, onClose, onSuccess }) {
  const { profile } = useAuth()
  const [projects, setProjects] = useState([])
  const [selectedProject, setSelectedProject] = useState('')
  const [customProject, setCustomProject] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetchingProjects, setFetchingProjects] = useState(true)

  useEffect(() => {
    if (!profile) return
    supabase
      .from('projects')
      .select('id, title')
      .eq('owner_id', profile.id)
      .eq('status', 'open')
      .then(({ data }) => {
        setProjects(data || [])
        setFetchingProjects(false)
      })
  }, [profile])

  async function handleSend() {
    if (!message || message.trim().length < 20) {
      toast.error('Message must be at least 20 characters')
      return
    }
    setLoading(true)
    try {
      // Check if already sent
      const { data: existing } = await supabase
        .from('team_requests')
        .select('id')
        .eq('from_profile_id', profile.id)
        .eq('to_profile_id', targetProfile.id)
        .single()

      if (existing) {
        toast.error('You already sent a request to this person')
        setLoading(false)
        return
      }

      const { error } = await supabase.from('team_requests').insert({
        from_profile_id: profile.id,
        to_profile_id: targetProfile.id,
        project_id: selectedProject || null,
        message: message.trim(),
        status: 'pending'
      })
      if (error) throw error

      // Insert notification
      await supabase.from('notifications').insert({
        user_id: targetProfile.id,
        title: 'New team request',
        message: `${profile.full_name} wants to collaborate with you!`,
        type: 'request',
        related_id: targetProfile.id
      })

      toast.success(`Request sent to ${targetProfile.full_name}!`)
      onSuccess?.()
      onClose()
    } catch (err) {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-xl w-full sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-slate-800">Send Collaboration Request</h2>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">&times;</button>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-5">
            <InitialsAvatar name={targetProfile.full_name} photoUrl={targetProfile.profile_photo_url} size={44} />
            <div>
              <p className="font-semibold text-slate-800">{targetProfile.full_name}</p>
              <p className="text-sm text-slate-500">{targetProfile.branch} · Year {targetProfile.year}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Project</label>
              {fetchingProjects ? (
                <div className="h-10 bg-slate-100 rounded-lg animate-pulse" />
              ) : projects.length > 0 ? (
                <select
                  value={selectedProject}
                  onChange={e => setSelectedProject(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Select a project (optional)</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Enter project name (optional)"
                  value={customProject}
                  onChange={e => setCustomProject(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                rows={4}
                placeholder="Introduce yourself and explain why you'd like to collaborate..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              />
              <p className={`text-xs mt-1 ${message.length < 20 ? 'text-red-400' : 'text-slate-400'}`}>
                {message.length}/20 minimum characters
              </p>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium text-sm hover:bg-slate-50">
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={loading || message.trim().length < 20}
              className="flex-1 py-2.5 rounded-xl bg-primary text-white font-medium text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending...</> : 'Send Request'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
