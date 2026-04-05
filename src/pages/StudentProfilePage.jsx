import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { InitialsAvatar, SkillChip, StarRating, EmptyState } from '../components/index'
import SendRequestModal from '../components/SendRequestModal'
import { calculateMatch, timeAgo, PROJECT_TYPE_COLORS } from '../utils/helpers'
import toast from 'react-hot-toast'

export default function StudentProfilePage() {
  const { id } = useParams()
  const { profile: myProfile } = useAuth()
  const [profile, setProfile] = useState(null)
  const [projects, setProjects] = useState([])
  const [ratings, setRatings] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const isOwnProfile = myProfile?.id === id

  useEffect(() => {
    fetchAll()
  }, [id])

  async function fetchAll() {
    setLoading(true)
    try {
      const [{ data: p }, { data: proj }, { data: rats }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', id).single(),
        supabase.from('projects').select('*').eq('owner_id', id).order('created_at', { ascending: false }),
        supabase.from('ratings').select('*, reviewer:profiles!ratings_rated_by_id_fkey(full_name, profile_photo_url)').eq('rated_user_id', id).order('created_at', { ascending: false }),
      ])
      setProfile(p)
      setProjects(proj || [])
      setRatings(rats || [])
    } catch {
      toast.error('Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-32 bg-slate-100 rounded-xl animate-pulse" />)}
        </div>
      </AppLayout>
    )
  }

  if (!profile) {
    return <AppLayout><EmptyState icon="😕" title="Profile not found" message="This student profile doesn't exist." /></AppLayout>
  }

  const mySkills = myProfile?.skills || []
  const theirSkills = profile.skills || []
  const match = calculateMatch(mySkills, theirSkills)
  const commonSkills = mySkills.filter(s => theirSkills.includes(s))
  const complementarySkills = theirSkills.filter(s => !mySkills.includes(s))

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Hero */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            <InitialsAvatar name={profile.full_name} photoUrl={profile.profile_photo_url} size={96} />
            <div className="flex-1">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">{profile.full_name}</h1>
                  <p className="text-slate-500 mt-0.5">{profile.branch} · Year {profile.year}{profile.roll_number ? ` · ${profile.roll_number}` : ''}</p>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${profile.available_for_team ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                  {profile.available_for_team ? '✅ Open to Team Up' : '❌ Not Available'}
                </span>
              </div>

              {profile.bio && <p className="text-slate-600 text-sm mt-3 leading-relaxed">{profile.bio}</p>}

              <div className="flex items-center gap-3 mt-4">
                <StarRating rating={profile.average_rating || 0} />
                <span className="text-sm text-slate-500">{profile.average_rating ? profile.average_rating.toFixed(1) : 'No ratings yet'}</span>
                {profile.total_ratings > 0 && <span className="text-xs text-slate-400">({profile.total_ratings} review{profile.total_ratings !== 1 ? 's' : ''})</span>}
              </div>

              <div className="flex flex-wrap gap-3 mt-4">
                {profile.github_url && (
                  <a href={profile.github_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
                    <span>🐙</span> GitHub
                  </a>
                )}
                {profile.linkedin_url && (
                  <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
                    <span>💼</span> LinkedIn
                  </a>
                )}
                {isOwnProfile ? (
                  <Link to="/my-profile" className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-blue-700">
                    ✏️ Edit Profile
                  </Link>
                ) : (
                  <button onClick={() => setShowModal(true)} disabled={!profile.available_for_team}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">
                    🤝 Send Request
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Match score (only if viewing another person) */}
        {!isOwnProfile && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <h2 className="font-semibold text-slate-800 mb-4">AI Match Analysis</h2>
            <div className="flex items-center gap-6">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center text-xl font-extrabold border-4 flex-shrink-0 ${match >= 70 ? 'border-green-400 text-green-600 bg-green-50' : match >= 40 ? 'border-yellow-400 text-yellow-600 bg-yellow-50' : 'border-slate-300 text-slate-600 bg-slate-50'}`}>
                {match}%
              </div>
              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Common Skills ({commonSkills.length})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {commonSkills.length > 0 ? commonSkills.map(s => <SkillChip key={s} skill={s} variant="common" />) : <span className="text-xs text-slate-400">No common skills</span>}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Complementary Skills ({complementarySkills.length})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {complementarySkills.slice(0, 8).map(s => <SkillChip key={s} skill={s} variant="complementary" />)}
                    {complementarySkills.length > 8 && <span className="text-xs text-slate-400">+{complementarySkills.length - 8} more</span>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* All skills */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Skills ({theirSkills.length})</h2>
          {theirSkills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {theirSkills.map(s => <SkillChip key={s} skill={s} />)}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No skills listed.</p>
          )}
        </div>

        {/* Projects */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Projects Posted ({projects.length})</h2>
          {projects.length === 0 ? (
            <EmptyState icon="📁" title="No projects yet" message="This student hasn't posted any projects." />
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {projects.map(p => (
                <div key={p.id} className="border border-slate-100 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs px-2 py-0.5 rounded-lg font-medium ${PROJECT_TYPE_COLORS[p.project_type] || 'bg-slate-100 text-slate-600'}`}>{p.project_type}</span>
                    <span className={`text-xs font-medium ${p.status === 'open' ? 'text-green-600' : 'text-slate-400'}`}>{p.status}</span>
                  </div>
                  <h3 className="font-medium text-slate-800 text-sm">{p.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{p.slots_remaining}/{p.team_size} slots remaining</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ratings */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Ratings & Reviews</h2>
          {ratings.length === 0 ? (
            <EmptyState icon="⭐" title="No reviews yet" message="Reviews will appear here after collaborating on projects." />
          ) : (
            <div className="space-y-4">
              {ratings.map(r => (
                <div key={r.id} className="flex gap-4 p-4 bg-slate-50 rounded-xl">
                  <InitialsAvatar name={r.reviewer?.full_name} photoUrl={r.reviewer?.profile_photo_url} size={40} />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-semibold text-sm text-slate-800">{r.reviewer?.full_name}</p>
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
      </div>

      {showModal && (
        <SendRequestModal targetProfile={profile} onClose={() => setShowModal(false)} onSuccess={() => setShowModal(false)} />
      )}
    </AppLayout>
  )
}
