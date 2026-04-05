import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { InitialsAvatar, StarRating } from '../components/index'
import { PROJECT_TYPE_COLORS } from '../utils/helpers'

export default function FacultyPage() {
  const [stats, setStats] = useState({ students: null, projects: null, teams: null })
  const [students, setStudents] = useState([])
  const [projects, setProjects] = useState([])
  const [teams, setTeams] = useState([])
  const [skillsData, setSkillsData] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortCol, setSortCol] = useState('full_name')
  const [sortDir, setSortDir] = useState('asc')

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchAll() {
    setLoading(true)
    const [s, p, t, tr] = await Promise.all([
      supabase.from('profiles').select('*').order('full_name'),
      supabase.from('projects').select('*, owner:profiles!projects_owner_id_fkey(full_name, branch)').order('created_at', { ascending: false }),
      supabase.from('team_requests').select('*, from_profile:profiles!team_requests_from_profile_id_fkey(full_name, profile_photo_url), to_profile:profiles!team_requests_to_profile_id_fkey(full_name, profile_photo_url), project:projects(title)').eq('status', 'accepted'),
      supabase.from('team_requests').select('*', { count: 'exact', head: true }).eq('status', 'accepted'),
    ])

    setStudents(s.data || [])
    setProjects(p.data || [])
    setTeams(tr.data || [])
    setStats({ students: s.data?.length || 0, projects: p.data?.length || 0, teams: tr.count || 0 })

    // Skill analytics
    const skillCounts = {}
    ;(s.data || []).forEach(prof => {
      ;(prof.skills || []).forEach(skill => {
        skillCounts[skill] = (skillCounts[skill] || 0) + 1
      })
    })
    const sorted = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([skill, count]) => ({ skill, count }))
    setSkillsData(sorted)
    setLoading(false)
  }

  const filteredStudents = useMemo(() => {
    let list = students.filter(s => {
      const q = search.toLowerCase()
      return !q || s.full_name?.toLowerCase().includes(q) || s.branch?.toLowerCase().includes(q) || s.roll_number?.toLowerCase().includes(q)
    })
    list.sort((a, b) => {
      let va = a[sortCol] ?? '', vb = b[sortCol] ?? ''
      if (typeof va === 'number') return sortDir === 'asc' ? va - vb : vb - va
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va))
    })
    return list
  }, [students, search, sortCol, sortDir])

  function toggleSort(col) {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(col); setSortDir('asc') }
  }

  const SortIcon = ({ col }) => sortCol === col ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ' ↕'

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Nav */}
      <nav className="bg-white border-b border-slate-100 px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-sm">T</div>
          <span className="font-bold text-slate-800 text-lg">TeamSync</span>
          <span className="ml-2 text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full font-medium">Faculty View</span>
        </Link>
        <Link to="/" className="text-sm text-slate-500 hover:text-primary">← Back to Home</Link>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Faculty Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Real-time overview of all students, projects, and teams</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Students', val: stats.students, icon: '👥', color: 'bg-blue-50 text-blue-600' },
            { label: 'Total Projects', val: stats.projects, icon: '📁', color: 'bg-purple-50 text-purple-600' },
            { label: 'Teams Formed', val: stats.teams, icon: '🤝', color: 'bg-green-50 text-green-600' },
            { label: 'Top Skill', val: skillsData[0]?.skill || '—', icon: '⭐', color: 'bg-yellow-50 text-yellow-600' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
              <div className={`w-10 h-10 rounded-xl ${s.color} flex items-center justify-center text-xl mb-3`}>{s.icon}</div>
              {loading ? <div className="h-7 bg-slate-100 rounded animate-pulse w-2/3 mb-1" /> : (
                <div className="text-2xl font-bold text-slate-800">{s.val ?? 0}</div>
              )}
              <div className="text-xs text-slate-500 font-medium">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Students Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-800">All Students ({filteredStudents.length})</h2>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search students..."
                className="border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 w-full sm:w-64" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {[['full_name', 'Name'], ['branch', 'Branch'], ['year', 'Year'], ['skills', 'Skills'], ['average_rating', 'Rating'], ['available_for_team', 'Available']].map(([col, label]) => (
                    <th key={col} onClick={() => toggleSort(col)}
                      className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-primary select-none whitespace-nowrap">
                      {label}<SortIcon col={col} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="px-4 py-3"><div className="h-8 bg-slate-100 rounded animate-pulse" /></td></tr>
                  ))
                ) : filteredStudents.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <InitialsAvatar name={s.full_name} photoUrl={s.profile_photo_url} size={32} />
                        <div>
                          <p className="font-medium text-slate-800">{s.full_name}</p>
                          {s.roll_number && <p className="text-xs text-slate-400">{s.roll_number}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.branch || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{s.year ? `Year ${s.year}` : '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{(s.skills || []).length} skills</td>
                    <td className="px-4 py-3">
                      {s.average_rating ? <StarRating rating={s.average_rating} size={12} /> : <span className="text-slate-400 text-xs">No ratings</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.available_for_team ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {s.available_for_team ? '✅ Yes' : '❌ No'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Projects Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">All Projects ({projects.length})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Title', 'Type', 'Owner', 'Required Skills', 'Status', 'Slots'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="px-4 py-3"><div className="h-8 bg-slate-100 rounded animate-pulse" /></td></tr>
                  ))
                ) : projects.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-xs">
                      <p className="truncate">{p.title}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-lg font-medium ${PROJECT_TYPE_COLORS[p.project_type] || 'bg-slate-100 text-slate-600'}`}>{p.project_type}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.owner?.full_name}</td>
                    <td className="px-4 py-3 text-slate-500">{(p.required_skills || []).slice(0, 3).join(', ')}{(p.required_skills || []).length > 3 ? ` +${p.required_skills.length - 3}` : ''}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.status === 'open' ? 'bg-green-100 text-green-700' : p.status === 'closed' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.slots_remaining}/{p.team_size}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Teams */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Teams Formed ({teams.length})</h2>
          {loading ? (
            <div className="space-y-3">{[1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
          ) : teams.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No teams formed yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {teams.map(t => (
                <div key={t.id} className="border border-slate-100 rounded-xl p-4">
                  <p className="font-medium text-sm text-slate-800 mb-2 truncate">{t.project?.title || 'Project'}</p>
                  <div className="flex items-center gap-2">
                    <InitialsAvatar name={t.from_profile?.full_name} photoUrl={t.from_profile?.profile_photo_url} size={28} />
                    <span className="text-xs text-slate-600 truncate">{t.from_profile?.full_name}</span>
                    <span className="text-slate-400 text-xs">↔</span>
                    <InitialsAvatar name={t.to_profile?.full_name} photoUrl={t.to_profile?.profile_photo_url} size={28} />
                    <span className="text-xs text-slate-600 truncate">{t.to_profile?.full_name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Skills Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800 mb-5">Skills Analytics — Top 20</h2>
          {loading ? (
            <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
          ) : skillsData.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No skills data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={skillsData} layout="vertical" margin={{ top: 0, right: 30, left: 100, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="skill" tick={{ fontSize: 11 }} width={100} />
                <Tooltip formatter={(v) => [`${v} students`, 'Count']} />
                <Bar dataKey="count" fill="#2563EB" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  )
}
