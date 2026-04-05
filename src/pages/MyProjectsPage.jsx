import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { InitialsAvatar, SkillChip, SkeletonCard, EmptyState, ConfirmDialog } from '../components/index'
import { calculateMatch, timeAgo, PROJECT_TYPE_COLORS } from '../utils/helpers'
import toast from 'react-hot-toast'

export default function MyProjectsPage() {
  const { profile } = useAuth()
  const [projects, setProjects] = useState([])
  const [joinedProjects, setJoinedProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedProject, setExpandedProject] = useState(null)
  const [projectRequests, setProjectRequests] = useState({})
  const [loadingRequests, setLoadingRequests] = useState({})
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    if (profile) fetchProjects()
  }, [profile])

  async function fetchProjects() {
    setLoading(true)
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('owner_id', profile.id)
      .order('created_at', { ascending: false })
    if (!error) setProjects(data || [])

    const { data: joinedData } = await supabase
      .from('team_requests')
      .select('project:projects(*)')
      .or(`from_profile_id.eq.${profile.id},to_profile_id.eq.${profile.id}`)
      .eq('status', 'accepted')
      .not('project_id', 'is', null)

    if (joinedData) {
      const validJoined = joinedData.map(d => d.project).filter(Boolean)
      const uniqueProjects = Array.from(new Set(validJoined.map(p => p.id)))
        .map(id => validJoined.find(p => p.id === id))
      // Filter out projects they own to avoid duplication
      setJoinedProjects(uniqueProjects.filter(p => p.owner_id !== profile.id))
    }

    setLoading(false)
  }

  async function fetchProjectRequests(projectId) {
    setLoadingRequests(prev => ({ ...prev, [projectId]: true }))
    const { data } = await supabase
      .from('team_requests')
      .select('*, requester:profiles!team_requests_from_profile_id_fkey(*)')
      .eq('project_id', projectId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setProjectRequests(prev => ({ ...prev, [projectId]: data || [] }))
    setLoadingRequests(prev => ({ ...prev, [projectId]: false }))
  }

  async function toggleExpand(projectId) {
    if (expandedProject === projectId) { setExpandedProject(null); return }
    setExpandedProject(projectId)
    fetchProjectRequests(projectId)
  }

  async function updateStatus(projectId, status) {
    const { error } = await supabase.from('projects').update({ status }).eq('id', projectId)
    if (!error) { toast.success(`Project marked as ${status}`); fetchProjects() }
    else toast.error('Failed to update project')
  }

  async function deleteProject(projectId) {
    const { error } = await supabase.from('projects').delete().eq('id', projectId)
    if (!error) { toast.success('Project deleted'); fetchProjects(); setDeleteConfirm(null) }
    else toast.error('Failed to delete project')
  }

  async function handleRequest(req, action) {
    const status = action === 'accept' ? 'accepted' : 'rejected'
    await supabase.from('team_requests').update({ status }).eq('id', req.id)

    if (action === 'accept') {
      const proj = projects.find(p => p.id === req.project_id)
      if (proj) {
        await supabase.from('projects').update({ slots_remaining: Math.max(0, proj.slots_remaining - 1) }).eq('id', proj.id)
      }
    }

    await supabase.from('notifications').insert({
      user_id: req.from_profile_id,
      title: action === 'accept' ? 'Request accepted! 🎉' : 'Request update',
      message: action === 'accept' ? `Your request for "${projects.find(p => p.id === req.project_id)?.title}" was accepted!` : 'Your collaboration request was not accepted.',
      type: action === 'accept' ? 'accepted' : 'rejected',
    })

    toast.success(action === 'accept' ? 'Request accepted!' : 'Request rejected')
    fetchProjectRequests(req.project_id)
    fetchProjects()
  }

  const renderProjectCard = (project, isOwner) => {
    const filled = project.team_size - (project.slots_remaining || 0)
    const pct = Math.round((filled / project.team_size) * 100)
    const expanded = expandedProject === project.id
    const requests = projectRequests[project.id] || []

    return (
      <div key={project.id} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden mb-4">
        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className={`text-xs px-2 py-0.5 rounded-lg font-medium ${PROJECT_TYPE_COLORS[project.project_type] || 'bg-slate-100 text-slate-600'}`}>{project.project_type}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${project.status === 'open' ? 'bg-green-100 text-green-700' : project.status === 'closed' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'}`}>
                  {project.status}
                </span>
              </div>
              <h3 className="font-semibold text-slate-800">{project.title}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{project.description}</p>
            </div>
            <div className="flex flex-wrap gap-2 flex-shrink-0">
              <Link to={`/project/${project.id}/chat`} className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-xs font-bold hover:bg-blue-200">
                💬 Team Chat
              </Link>
              {isOwner && (
                <>
                  <button onClick={() => toggleExpand(project.id)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-200">
                    {expanded ? 'Hide Requests' : 'View Requests'}
                  </button>
                  {project.status === 'open' && (
                    <>
                      <button onClick={() => updateStatus(project.id, 'closed')} className="px-3 py-1.5 bg-yellow-100 text-yellow-700 rounded-lg text-xs font-medium hover:bg-yellow-200">Close</button>
                      <button onClick={() => updateStatus(project.id, 'completed')} className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-medium hover:bg-green-200">Complete</button>
                    </>
                  )}
                  <button onClick={() => setDeleteConfirm(project.id)} className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs font-medium hover:bg-red-200">Delete</button>
                </>
              )}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>{filled}/{project.team_size} members</span>
              <span>{project.slots_remaining} slots left</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>

        {/* Requests panel */}
        {expanded && isOwner && (
          <div className="border-t border-slate-100 bg-slate-50 p-5">
            <h4 className="font-semibold text-sm text-slate-700 mb-3">Pending Requests</h4>
            {loadingRequests[project.id] ? (
              <div className="h-20 bg-slate-200 rounded-xl animate-pulse" />
            ) : requests.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No pending requests for this project.</p>
            ) : (
              <div className="space-y-3">
                {requests.map(req => (
                  <RequestCard key={req.id} request={req} mySkills={profile.skills || []} onAccept={() => handleRequest(req, 'accept')} onReject={() => handleRequest(req, 'reject')} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Projects</h1>
            <p className="text-slate-500 text-sm mt-1">Manage your posted projects & joined teams</p>
          </div>
          <Link to="/post-project" className="px-4 py-2.5 bg-primary text-white rounded-xl font-medium text-sm hover:bg-blue-700 transition-colors shadow-sm">
            + New Project
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-40 bg-white rounded-xl animate-pulse" />)}</div>
        ) : (
          <>
            {/* Posted Projects section */}
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="text-primary">📋</span> Your Posted Projects
            </h2>
            {projects.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-100 mb-8">
                <EmptyState icon="📁" title="No projects yet" message="Post your first project and start finding teammates!"
                  action={<Link to="/post-project" className="px-4 py-2.5 bg-primary text-white rounded-xl font-medium text-sm">Post a Project</Link>} />
              </div>
            ) : (
              <div className="mb-8">
                {projects.map(p => renderProjectCard(p, true))}
              </div>
            )}

            {/* Joined Projects section */}
            <h2 className="text-lg font-bold text-slate-800 mb-4 mt-8 flex items-center gap-2">
              <span className="text-green-600">🤝</span> Teams You've Joined
            </h2>
            {joinedProjects.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-100">
                <EmptyState icon="🔍" title="Not in any teams yet" message="Find teammates and request to join their projects!"
                  action={<Link to="/find-teammates" className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-medium text-sm hover:bg-slate-200">Find Teammates</Link>} />
              </div>
            ) : (
              <div>
                {joinedProjects.map(p => renderProjectCard(p, false))}
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Project"
        message="Are you sure you want to delete this project? This action cannot be undone and will remove all associated requests."
        confirmLabel="Delete Project"
        danger
        onConfirm={() => deleteProject(deleteConfirm)}
        onCancel={() => setDeleteConfirm(null)}
      />
    </AppLayout>
  )
}

function RequestCard({ request: req, mySkills, onAccept, onReject }) {
  const match = calculateMatch(mySkills, req.requester?.skills || [])
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-4">
      <div className="flex items-start gap-3">
        <InitialsAvatar name={req.requester?.full_name} photoUrl={req.requester?.profile_photo_url} size={44} />
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-slate-800">{req.requester?.full_name}</p>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${match >= 70 ? 'bg-green-100 text-green-700' : match >= 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'}`}>
              {match}% match
            </span>
          </div>
          <p className="text-xs text-slate-500">{req.requester?.branch} · Year {req.requester?.year}</p>
          <div className="flex flex-wrap gap-1 my-2">
            {(req.requester?.skills || []).slice(0, 5).map(s => <SkillChip key={s} skill={s} />)}
          </div>
          <p className="text-sm text-slate-600 italic">"{req.message}"</p>
          <p className="text-xs text-slate-400 mt-1">{timeAgo(req.created_at)}</p>
        </div>
      </div>
      <div className="flex gap-3 mt-3">
        <button onClick={onReject} className="flex-1 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100">
          Reject
        </button>
        <button onClick={onAccept} className="flex-1 py-2 bg-green-100 text-green-700 rounded-xl text-sm font-medium hover:bg-green-200">
          Accept
        </button>
      </div>
    </div>
  )
}
