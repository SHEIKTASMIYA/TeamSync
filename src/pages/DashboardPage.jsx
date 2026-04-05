import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { InitialsAvatar, SkillChip, StarRating, SkeletonCard, EmptyState } from '../components/index'
import { calculateMatch, timeAgo, PROJECT_TYPE_COLORS } from '../utils/helpers'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const { profile } = useAuth()
  const [stats, setStats] = useState({ received: null, posted: null, joined: null })
  const [pendingRequests, setPendingRequests] = useState([])
  const [recommendedProjects, setRecommendedProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile) return
    fetchAll()

    const channel = supabase
      .channel('dashboard-requests')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'team_requests',
        filter: `to_profile_id=eq.${profile.id}`
      }, () => fetchAll())
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [profile])

  async function fetchAll() {
    if (!profile) return
    setLoading(true)
    try {
      const [recv, posted, joined, requests, projects] = await Promise.all([
        supabase.from('team_requests').select('*', { count: 'exact', head: true }).eq('to_profile_id', profile.id),
        supabase.from('projects').select('*', { count: 'exact', head: true }).eq('owner_id', profile.id),
        supabase.from('team_requests').select('*', { count: 'exact', head: true }).or(`from_profile_id.eq.${profile.id},to_profile_id.eq.${profile.id}`).eq('status', 'accepted'),
        supabase.from('team_requests').select('*, from_profile:profiles!team_requests_from_profile_id_fkey(*), project:projects(title)').eq('to_profile_id', profile.id).eq('status', 'pending').order('created_at', { ascending: false }).limit(3),
        supabase.from('projects').select('*, owner:profiles!projects_owner_id_fkey(full_name, branch)').eq('status', 'open').order('created_at', { ascending: false }).limit(20),
      ])

      setStats({ received: recv.count, posted: posted.count, joined: joined.count })
      setPendingRequests(requests.data || [])

      // Calculate match for recommended projects
      const mySkills = profile.skills || []
      const sorted = (projects.data || [])
        .map(p => ({ ...p, match: calculateMatch(mySkills, p.required_skills || []) }))
        .sort((a, b) => b.match - a.match)
        .slice(0, 3)
      setRecommendedProjects(sorted)
    } catch (err) {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  async function handleRequest(requestId, action, projectId) {
    const status = action === 'accept' ? 'accepted' : 'rejected'
    try {
      await supabase.from('team_requests').update({ status }).eq('id', requestId)
      if (action === 'accept' && projectId) {
        await supabase.rpc('decrement_slots', { project_id: projectId }).catch(() =>
          supabase.from('projects').select('slots_remaining').eq('id', projectId).single()
            .then(({ data }) => supabase.from('projects').update({ slots_remaining: Math.max(0, (data?.slots_remaining || 1) - 1) }).eq('id', projectId))
        )
      }
      const req = pendingRequests.find(r => r.id === requestId)
      if (req) {
        await supabase.from('notifications').insert({
          user_id: req.from_profile_id,
          title: action === 'accept' ? 'Request accepted! 🎉' : 'Request update',
          message: action === 'accept' ? 'Your collaboration request was accepted!' : 'Your request was not accepted.',
          type: action === 'accept' ? 'accepted' : 'rejected',
        })
      }
      toast.success(action === 'accept' ? 'Request accepted!' : 'Request rejected')
      fetchAll()
    } catch {
      toast.error('Something went wrong.')
    }
  }

  const pendingCount = pendingRequests.length

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-primary to-blue-600 rounded-2xl p-6 text-white">
          <div className="flex items-center gap-4">
            <InitialsAvatar name={profile?.full_name} photoUrl={profile?.profile_photo_url} size={52} className="border-2 border-white/30" />
            <div>
              <h1 className="text-xl font-bold">Hello, {profile?.full_name?.split(' ')[0]}! 👋</h1>
              <p className="text-blue-100 text-sm mt-0.5">
                {pendingCount > 0 ? `You have ${pendingCount} pending team request${pendingCount > 1 ? 's' : ''}` : 'Welcome back to TeamSync'}
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Requests Received', val: stats.received, icon: '📬', color: 'bg-blue-50 text-blue-600' },
            { label: 'Projects Posted', val: stats.posted, icon: '📁', color: 'bg-purple-50 text-purple-600' },
            { label: 'Teams Joined', val: stats.joined, icon: '🤝', color: 'bg-green-50 text-green-600' },
            { label: 'Your Rating', val: profile?.average_rating ? `${profile.average_rating}/5` : 'No ratings', icon: '⭐', color: 'bg-yellow-50 text-yellow-600' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center text-lg mb-3`}>{s.icon}</div>
              {loading ? (
                <div className="h-7 bg-slate-100 rounded animate-pulse w-2/3 mb-1" />
              ) : (
                <div className="text-2xl font-bold text-slate-800">{s.val ?? 0}</div>
              )}
              <div className="text-xs text-slate-500 font-medium">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Requests */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800">Recent Requests</h2>
              <Link to="/requests" className="text-xs text-primary font-medium hover:underline">View all →</Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}
              </div>
            ) : pendingRequests.length === 0 ? (
              <EmptyState icon="📭" title="No pending requests" message="When students send you team requests, they'll appear here." />
            ) : (
              <div className="space-y-3">
                {pendingRequests.map(req => (
                  <div key={req.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <InitialsAvatar name={req.from_profile?.full_name} photoUrl={req.from_profile?.profile_photo_url} size={40} />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-slate-800 truncate">{req.from_profile?.full_name}</p>
                      <p className="text-xs text-slate-500">{req.from_profile?.branch} · {req.project?.title || 'General'}</p>
                      <p className="text-xs text-slate-400">{timeAgo(req.created_at)}</p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => handleRequest(req.id, 'accept', req.project_id)}
                        className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-semibold hover:bg-green-200">✓</button>
                      <button onClick={() => handleRequest(req.id, 'reject', req.project_id)}
                        className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-200">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Your Skills */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-800">Your Skills</h2>
              <Link to="/my-profile" className="text-xs text-primary font-medium hover:underline">Edit →</Link>
            </div>
            {profile?.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map(s => <SkillChip key={s} skill={s} />)}
              </div>
            ) : (
              <EmptyState icon="🛠️" title="No skills added" message="Add your skills so others can find you." action={<Link to="/my-profile" className="text-primary text-sm font-medium hover:underline">Add skills →</Link>} />
            )}
          </div>
        </div>

        {/* Recommended Projects */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Recommended Projects</h2>
            <Link to="/projects" className="text-xs text-primary font-medium hover:underline">Browse all →</Link>
          </div>
          {loading ? (
            <div className="grid sm:grid-cols-3 gap-4">{[1,2,3].map(i => <SkeletonCard key={i} />)}</div>
          ) : recommendedProjects.length === 0 ? (
            <EmptyState icon="🚀" title="No open projects" message="Check back soon or be the first to post!" action={<Link to="/post-project" className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium">Post a Project</Link>} />
          ) : (
            <div className="grid sm:grid-cols-3 gap-4">
              {recommendedProjects.map(p => (
                <div key={p.id} className="border border-slate-100 rounded-xl p-4 hover:shadow-md hover:-translate-y-0.5 transition-all">
                  <div className="flex items-start justify-between mb-2">
                    <span className={`text-xs px-2 py-1 rounded-lg font-medium ${PROJECT_TYPE_COLORS[p.project_type] || 'bg-slate-100 text-slate-600'}`}>{p.project_type}</span>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${p.match >= 70 ? 'bg-green-100 text-green-700' : p.match >= 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-500'}`}>{p.match}%</span>
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm mb-1 line-clamp-2">{p.title}</h3>
                  <p className="text-xs text-slate-500 mb-3 line-clamp-2">{p.description}</p>
                  <Link to={`/projects`} className="text-xs text-primary font-semibold hover:underline">View →</Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
