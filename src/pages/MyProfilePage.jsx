import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import SkillSelector from '../components/SkillSelector'
import { InitialsAvatar, StarRating, EmptyState } from '../components/index'
import { timeAgo } from '../utils/helpers'
import toast from 'react-hot-toast'

const BRANCHES = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT']
const YEARS = [{ label: '1st Year', val: 1 }, { label: '2nd Year', val: 2 }, { label: '3rd Year', val: 3 }, { label: '4th Year', val: 4 }]

export default function MyProfilePage() {
  const { user, profile, refreshProfile } = useAuth()
  const [form, setForm] = useState({ full_name: '', bio: '', branch: '', year: '', roll_number: '', github_url: '', linkedin_url: '' })
  const [skills, setSkills] = useState([])
  const [available, setAvailable] = useState(true)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [ratings, setRatings] = useState([])
  const [teams, setTeams] = useState([])
  const [dataLoading, setDataLoading] = useState(true)

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        bio: profile.bio || '',
        branch: profile.branch || '',
        year: profile.year || '',
        roll_number: profile.roll_number || '',
        github_url: profile.github_url || '',
        linkedin_url: profile.linkedin_url || '',
      })
      setSkills(profile.skills || [])
      setAvailable(profile.available_for_team ?? true)
      setPhotoPreview(profile.profile_photo_url || null)
      fetchExtra()
    }
  }, [profile])

  async function fetchExtra() {
    setDataLoading(true)
    const [{ data: rats }, { data: teamsData }] = await Promise.all([
      supabase.from('ratings').select('*, reviewer:profiles!ratings_rated_by_id_fkey(full_name, profile_photo_url)').eq('rated_user_id', profile.id).order('created_at', { ascending: false }),
      supabase.from('team_requests')
        .select('*, project:projects(title), other:profiles!team_requests_from_profile_id_fkey(full_name)')
        .or(`from_profile_id.eq.${profile.id},to_profile_id.eq.${profile.id}`)
        .eq('status', 'accepted')
        .order('created_at', { ascending: false })
    ])
    setRatings(rats || [])
    setTeams(teamsData || [])
    setDataLoading(false)
  }

  function handlePhoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setPhotoFile(file)
    const reader = new FileReader()
    reader.onload = ev => setPhotoPreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.full_name.trim()) { toast.error('Full name is required'); return }
    setLoading(true)
    try {
      let photoUrl = profile.profile_photo_url
      if (photoFile && user) {
        const ext = photoFile.name.split('.').pop()
        const { data: upData, error: upErr } = await supabase.storage.from('avatars').upload(`${user.id}.${ext}`, photoFile, { upsert: true })
        if (!upErr) {
          const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(`${user.id}.${ext}`)
          photoUrl = urlData.publicUrl
        }
      }

      const { error } = await supabase.from('profiles').update({
        full_name: form.full_name.trim(),
        bio: form.bio.trim(),
        branch: form.branch,
        year: parseInt(form.year) || null,
        roll_number: form.roll_number.trim() || null,
        github_url: form.github_url.trim() || null,
        linkedin_url: form.linkedin_url.trim() || null,
        profile_photo_url: photoUrl,
        skills,
        available_for_team: available,
      }).eq('user_id', user.id)

      if (error) throw error
      await refreshProfile()
      toast.success('Profile updated successfully!')
    } catch {
      toast.error('Failed to update profile.')
    } finally {
      setLoading(false)
    }
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
          <form onSubmit={handleSave} className="space-y-5">
            {/* Photo */}
            <div className="flex items-center gap-5">
              {photoPreview ? (
                <img src={photoPreview} className="w-20 h-20 rounded-full object-cover border-2 border-primary" alt="Profile" />
              ) : (
                <InitialsAvatar name={form.full_name} size={80} />
              )}
              <div>
                <label className="cursor-pointer px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 block w-fit">
                  Change Photo
                  <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
                </label>
                <p className="text-xs text-slate-400 mt-1">JPG or PNG, max 5MB</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                <input value={form.full_name} onChange={e => set('full_name', e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Roll Number</label>
                <input value={form.roll_number} onChange={e => set('roll_number', e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Branch</label>
                <select value={form.branch} onChange={e => set('branch', e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                  <option value="">Select branch</option>
                  {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Year</label>
                <select value={form.year} onChange={e => set('year', e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                  <option value="">Select year</option>
                  {YEARS.map(y => <option key={y.val} value={y.val}>{y.label}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Bio ({form.bio.length}/300)</label>
              <textarea value={form.bio} onChange={e => e.target.value.length <= 300 && set('bio', e.target.value)} rows={4}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">GitHub URL</label>
                <input value={form.github_url} onChange={e => set('github_url', e.target.value)} placeholder="https://github.com/..."
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">LinkedIn URL</label>
                <input value={form.linkedin_url} onChange={e => set('linkedin_url', e.target.value)} placeholder="https://linkedin.com/in/..."
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
            </div>

            {/* Availability */}
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div>
                <p className="font-medium text-slate-800">Available for team requests</p>
                <p className="text-xs text-slate-500 mt-0.5">Allow others to send you collaboration requests</p>
              </div>
              <button type="button" onClick={() => setAvailable(!available)}
                className={`relative w-14 h-7 rounded-full transition-colors ${available ? 'bg-primary' : 'bg-slate-300'}`}>
                <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${available ? 'translate-x-8' : 'translate-x-1'}`} />
              </button>
            </div>

            {/* Skills */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Skills</label>
              <SkillSelector selected={skills} onChange={setSkills} />
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3.5 bg-primary text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-60 flex items-center justify-center gap-2 transition-all">
              {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</> : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Ratings */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Ratings Received</h2>
          {dataLoading ? <div className="h-20 bg-slate-100 rounded-xl animate-pulse" /> :
            ratings.length === 0 ? (
              <EmptyState icon="⭐" title="No ratings yet" message="Complete a project collaboration to receive ratings!" />
            ) : (
              <div className="space-y-4">
                {ratings.map(r => (
                  <div key={r.id} className="flex gap-4 p-4 bg-slate-50 rounded-xl">
                    <InitialsAvatar name={r.reviewer?.full_name} photoUrl={r.reviewer?.profile_photo_url} size={40} />
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-semibold text-sm">{r.reviewer?.full_name}</p>
                        <span className="text-xs text-slate-400">{timeAgo(r.created_at)}</span>
                      </div>
                      <StarRating rating={r.score} size={14} />
                      {r.review_text && <p className="text-sm text-slate-600 mt-2">{r.review_text}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>

        {/* Teams */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">My Teams</h2>
          {dataLoading ? <div className="h-20 bg-slate-100 rounded-xl animate-pulse" /> :
            teams.length === 0 ? (
              <EmptyState icon="🤝" title="No teams formed yet" message="Start collaborating with other students!" />
            ) : (
              <div className="space-y-3">
                {teams.map(t => (
                  <div key={t.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                    <div>
                      <p className="font-medium text-sm text-slate-800">{t.project?.title || 'Project'}</p>
                      <p className="text-xs text-slate-500">With {t.other?.full_name} · {timeAgo(t.created_at)}</p>
                    </div>
                    <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium">Accepted</span>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>
    </AppLayout>
  )
}
