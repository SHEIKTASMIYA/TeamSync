import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import SkillSelector from '../components/SkillSelector'
import { PROJECT_TYPES } from '../utils/helpers'
import toast from 'react-hot-toast'

export default function PostProjectPage() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ title: '', description: '', project_type: '', team_size: '2', deadline: '' })
  const [requiredSkills, setRequiredSkills] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  function validate() {
    const e = {}
    if (!form.title.trim()) e.title = 'Title is required'
    if (!form.description.trim() || form.description.trim().length < 100) e.description = 'Description must be at least 100 characters'
    if (!form.project_type) e.project_type = 'Select a project type'
    if (requiredSkills.length === 0) e.skills = 'Select at least one required skill'
    const ts = parseInt(form.team_size)
    if (!ts || ts < 2 || ts > 10) e.team_size = 'Team size must be between 2 and 10'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const ts = parseInt(form.team_size)
      const { error } = await supabase.from('projects').insert({
        owner_id: profile.id,
        title: form.title.trim(),
        description: form.description.trim(),
        project_type: form.project_type,
        required_skills: requiredSkills,
        team_size: ts,
        slots_remaining: ts - 1,
        deadline: form.deadline || null,
        status: 'open',
      })
      if (error) throw error
      toast.success('Project posted successfully! 🚀')
      navigate('/my-projects')
    } catch {
      toast.error('Failed to post project. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Post a Project</h1>
          <p className="text-slate-500 text-sm mt-1">Find the right teammates for your project</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Project Title <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={form.title}
                onChange={e => set('title', e.target.value)}
                placeholder="e.g. AI-powered Study Planner App"
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${errors.title ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
              />
              {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Description <span className="text-red-500">*</span>
                <span className="text-slate-400 font-normal ml-2">({form.description.length}/min 100 chars)</span>
              </label>
              <textarea
                value={form.description}
                onChange={e => set('description', e.target.value)}
                rows={6}
                placeholder="Describe your project, what problem it solves, what you're building, and what kind of teammates you're looking for..."
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none ${errors.description ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
              />
              {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Project Type <span className="text-red-500">*</span></label>
                <select
                  value={form.project_type}
                  onChange={e => set('project_type', e.target.value)}
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${errors.project_type ? 'border-red-400' : 'border-slate-200'}`}
                >
                  <option value="">Select type</option>
                  {PROJECT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                {errors.project_type && <p className="mt-1 text-xs text-red-500">{errors.project_type}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Team Size Needed <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  min="2" max="10"
                  value={form.team_size}
                  onChange={e => set('team_size', e.target.value)}
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${errors.team_size ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
                />
                {errors.team_size && <p className="mt-1 text-xs text-red-500">{errors.team_size}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Application Deadline (optional)</label>
              <input
                type="date"
                value={form.deadline}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => set('deadline', e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Required Skills <span className="text-red-500">*</span></label>
              <SkillSelector selected={requiredSkills} onChange={setRequiredSkills} />
              {errors.skills && <p className="mt-2 text-xs text-red-500">{errors.skills}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-primary text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
            >
              {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Posting...</> : '🚀 Post Project'}
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  )
}
