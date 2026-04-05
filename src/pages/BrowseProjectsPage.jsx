import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { InitialsAvatar, SkillChip, MatchBadge, SkeletonCard, EmptyState } from '../components/index'
import SendRequestModal from '../components/SendRequestModal'
import { calculateMatch, timeAgo, PROJECT_TYPE_COLORS, PROJECT_TYPES } from '../utils/helpers'
import toast from 'react-hot-toast'

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md border-b border-slate-100 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-sm">T</div>
          <span className="font-bold text-slate-800 text-lg">TeamSync</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm text-slate-600 hover:text-primary font-medium">Login</Link>
          <Link to="/register" className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium">Register</Link>
        </div>
      </div>
    </nav>
  )
}

export default function BrowseProjectsPage() {
  const { profile } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState([])
  const [sort, setSort] = useState('newest')
  const [selectedProject, setSelectedProject] = useState(null)
  const [detailProject, setDetailProject] = useState(null)

  useEffect(() => {
    fetchProjects()

    const channel = supabase.channel('projects-browse')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, fetchProjects)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchProjects() {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*, owner:profiles!projects_owner_id_fkey(id, full_name, branch, year, profile_photo_url)')
        .eq('status', 'open')
        .order('created_at', { ascending: false })
      if (error) throw error
      const mySkills = profile?.skills || []
      const withMatch = (data || []).map(p => ({ ...p, match: calculateMatch(mySkills, p.required_skills || []) }))
      setProjects(withMatch)
    } catch {
      toast.error('Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  const filtered = useMemo(() => {
    let res = projects.filter(p => {
      const q = search.toLowerCase()
      if (q && !p.title?.toLowerCase().includes(q) && !(p.required_skills || []).some(s => s.toLowerCase().includes(q))) return false
      if (typeFilter.length && !typeFilter.includes(p.project_type)) return false
      return true
    })

    if (sort === 'newest') res = [...res].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    else if (sort === 'match') res = [...res].sort((a, b) => b.match - a.match)
    else if (sort === 'deadline') res = [...res].filter(p => p.deadline).sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    return res
  }, [projects, search, typeFilter, sort])

  const isDeadlineSoon = (d) => d && (new Date(d) - new Date()) < 7 * 86400000

  const Content = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="absolute left-4 top-3.5 text-slate-400">🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search projects..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm" />
        </div>
        <select value={sort} onChange={e => setSort(e.target.value)}
          className="border border-slate-200 rounded-xl px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/30">
          <option value="newest">Newest First</option>
          <option value="match">Best Match</option>
          <option value="deadline">Deadline Soon</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {PROJECT_TYPES.map(t => (
          <button key={t} onClick={() => setTypeFilter(f => f.includes(t) ? f.filter(x => x !== t) : [...f, t])}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${typeFilter.includes(t) ? 'bg-primary text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary'}`}>
            {t}
          </button>
        ))}
        {typeFilter.length > 0 && (
          <button onClick={() => setTypeFilter([])} className="px-3 py-1.5 text-sm text-red-500 hover:underline">Clear</button>
        )}
      </div>

      <p className="text-sm text-slate-500">{filtered.length} open projects</p>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}</div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="🚀" title="No open projects" message="No open projects yet. Be the first to post one!"
          action={profile ? <Link to="/post-project" className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium">Post a Project</Link> : <Link to="/register" className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium">Join TeamSync</Link>} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(p => (
            <ProjectCard key={p.id} project={p} onView={() => setDetailProject(p)} onInterested={() => setSelectedProject(p)} />
          ))}
        </div>
      )}
    </div>
  )

  if (profile) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">Browse Projects</h1>
            <p className="text-slate-500 text-sm mt-1">Find projects that match your skills</p>
          </div>
          <Content />
        </div>
        {detailProject && <ProjectDetailModal project={detailProject} onClose={() => setDetailProject(null)} onInterested={() => { setSelectedProject(detailProject); setDetailProject(null) }} />}
        {selectedProject && profile && <SendRequestModal targetProfile={selectedProject.owner} onClose={() => setSelectedProject(null)} onSuccess={() => setSelectedProject(null)} />}
      </AppLayout>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 pt-24 pb-16">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Browse Projects</h1>
          <p className="text-slate-500 text-sm mt-1">Find projects that match your skills — <Link to="/register" className="text-primary font-medium">join to apply</Link></p>
        </div>
        <Content />
      </div>
      {detailProject && <ProjectDetailModal project={detailProject} onClose={() => setDetailProject(null)} onInterested={null} />}
    </div>
  )
}

function ProjectCard({ project: p, onView, onInterested }) {
  const skills = p.required_skills || []
  const filled = p.team_size - (p.slots_remaining || 0)
  const pct = Math.round((filled / p.team_size) * 100)
  const soon = isDeadlineSoon(p.deadline)

  function isDeadlineSoon(d) { return d && (new Date(d) - new Date()) < 7 * 86400000 }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <span className={`text-xs px-2 py-1 rounded-lg font-medium ${PROJECT_TYPE_COLORS[p.project_type] || 'bg-slate-100 text-slate-600'}`}>{p.project_type}</span>
        <MatchBadge pct={p.match} />
      </div>
      <h3 className="font-semibold text-slate-800 mb-2 line-clamp-2">{p.title}</h3>
      <p className="text-xs text-slate-500 line-clamp-3 mb-3">{p.description}</p>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {skills.slice(0, 4).map(s => <SkillChip key={s} skill={s} />)}
        {skills.length > 4 && <span className="text-xs text-slate-400 px-2 py-1 bg-slate-100 rounded-lg">+{skills.length - 4}</span>}
      </div>

      {p.owner && (
        <div className="flex items-center gap-2 mb-3">
          <InitialsAvatar name={p.owner.full_name} photoUrl={p.owner.profile_photo_url} size={20} />
          <span className="text-xs text-slate-500">{p.owner.full_name} · {p.owner.branch}</span>
        </div>
      )}

      <div className="mb-3">
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>{filled}/{p.team_size} members</span>
          <span>{p.slots_remaining} slots left</span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {p.deadline && (
        <p className={`text-xs mb-3 font-medium ${soon ? 'text-red-500' : 'text-slate-400'}`}>
          📅 Deadline: {new Date(p.deadline).toLocaleDateString()} {soon && '⚠️'}
        </p>
      )}

      <div className="flex gap-2 mt-auto">
        <button onClick={onView} className="flex-1 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
          View Details
        </button>
        {onInterested && (
          <button onClick={onInterested} className="flex-1 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-blue-700">
            I'm Interested
          </button>
        )}
      </div>
    </div>
  )
}

function ProjectDetailModal({ project: p, onClose, onInterested }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-2xl sm:rounded-xl shadow-xl w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <span className={`text-xs px-2 py-1 rounded-lg font-medium ${PROJECT_TYPE_COLORS[p.project_type] || 'bg-slate-100 text-slate-600'}`}>{p.project_type}</span>
              <h2 className="text-xl font-bold text-slate-900 mt-2">{p.title}</h2>
            </div>
            <button onClick={onClose} className="text-slate-400 text-2xl leading-none hover:text-slate-600">&times;</button>
          </div>
          <p className="text-slate-600 text-sm leading-relaxed mb-4">{p.description}</p>
          <div className="mb-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Required Skills</p>
            <div className="flex flex-wrap gap-2">
              {(p.required_skills || []).map(s => <SkillChip key={s} skill={s} />)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
            <div className="p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-500">Team Size</p>
              <p className="font-semibold">{p.slots_remaining}/{p.team_size} slots left</p>
            </div>
            {p.deadline && (
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-xs text-slate-500">Deadline</p>
                <p className="font-semibold">{new Date(p.deadline).toLocaleDateString()}</p>
              </div>
            )}
          </div>
          {p.owner && (
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl mb-4">
              <InitialsAvatar name={p.owner.full_name} photoUrl={p.owner.profile_photo_url} size={40} />
              <div>
                <p className="font-semibold text-sm text-slate-800">{p.owner.full_name}</p>
                <p className="text-xs text-slate-500">{p.owner.branch} · Year {p.owner.year}</p>
              </div>
            </div>
          )}
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-slate-700 font-medium text-sm">Close</button>
            {onInterested && (
              <button onClick={onInterested} className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium text-sm hover:bg-blue-700">
                I'm Interested
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
