import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/AppLayout'
import { InitialsAvatar, SkillChip, MatchBadge, SkeletonCard, EmptyState } from '../components/index'
import SendRequestModal from '../components/SendRequestModal'
import { calculateMatch, SKILLS_DATA } from '../utils/helpers'
import toast from 'react-hot-toast'

const ALL_SKILLS = Object.values(SKILLS_DATA).flat()

export default function FindTeammatesPage() {
  const { profile } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ branches: [], years: [], skills: [], minMatch: 0, availableOnly: true })
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [filterOpen, setFilterOpen] = useState(false)

  useEffect(() => {
    fetchStudents()
  }, [profile])

  async function fetchStudents() {
    if (!profile) return
    setLoading(true)
    try {
      let q = supabase.from('profiles').select('*').neq('user_id', profile.user_id || '')
      if (filters.availableOnly) q = q.eq('available_for_team', true)
      const { data, error } = await q.order('created_at', { ascending: false })
      if (error) throw error
      const mySkills = profile.skills || []
      const withMatch = (data || []).map(s => ({ ...s, match: calculateMatch(mySkills, s.skills || []) }))
        .sort((a, b) => b.match - a.match)
      setStudents(withMatch)
    } catch {
      toast.error('Failed to load students')
    } finally {
      setLoading(false)
    }
  }

  const filtered = useMemo(() => {
    return students.filter(s => {
      const q = search.toLowerCase()
      if (q && !s.full_name?.toLowerCase().includes(q) && !(s.skills || []).some(sk => sk.toLowerCase().includes(q))) return false
      if (filters.branches.length && !filters.branches.includes(s.branch)) return false
      if (filters.years.length && !filters.years.includes(String(s.year))) return false
      if (filters.skills.length && !filters.skills.every(sk => (s.skills || []).includes(sk))) return false
      if (s.match < filters.minMatch) return false
      return true
    })
  }, [students, search, filters])

  const allBranches = [...new Set(students.map(s => s.branch).filter(Boolean))]

  function toggleFilter(key, val) {
    setFilters(f => ({
      ...f,
      [key]: f[key].includes(val) ? f[key].filter(x => x !== val) : [...f[key], val]
    }))
  }

  function clearFilters() {
    setFilters({ branches: [], years: [], skills: [], minMatch: 0, availableOnly: true })
    setSearch('')
  }

  const FilterPanel = () => (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">Filters</h3>
        <button onClick={clearFilters} className="text-xs text-primary hover:underline">Clear all</button>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Branch</p>
        <div className="space-y-1.5">
          {allBranches.map(b => (
            <label key={b} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={filters.branches.includes(b)} onChange={() => toggleFilter('branches', b)} className="rounded" />
              <span className="text-sm text-slate-700">{b}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Year</p>
        <div className="space-y-1.5">
          {['1', '2', '3', '4'].map(y => (
            <label key={y} className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={filters.years.includes(y)} onChange={() => toggleFilter('years', y)} className="rounded" />
              <span className="text-sm text-slate-700">Year {y}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Min Match %</p>
        <input type="range" min="0" max="100" step="10" value={filters.minMatch}
          onChange={e => setFilters(f => ({ ...f, minMatch: +e.target.value }))}
          className="w-full accent-primary" />
        <p className="text-xs text-slate-500 mt-1">{filters.minMatch}% minimum</p>
      </div>

      <div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={filters.availableOnly}
            onChange={e => { setFilters(f => ({ ...f, availableOnly: e.target.checked })); fetchStudents() }} className="rounded" />
          <span className="text-sm text-slate-700 font-medium">Available for teams only</span>
        </label>
      </div>
    </div>
  )

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Find Teammates</h1>
          <p className="text-slate-500 text-sm mt-1">AI-matched students based on complementary skills</p>
        </div>

        {/* Search bar */}
        <div className="relative mb-6">
          <span className="absolute left-4 top-3.5 text-slate-400">🔍</span>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or skill..."
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
          />
          <button className="lg:hidden absolute right-3 top-2.5 px-3 py-1 text-sm text-primary border border-primary rounded-lg" onClick={() => setFilterOpen(!filterOpen)}>
            Filters
          </button>
        </div>

        <div className="flex gap-6">
          {/* Filter sidebar desktop */}
          <div className="hidden lg:block w-64 flex-shrink-0">
            <FilterPanel />
          </div>

          {/* Mobile filter drawer */}
          {filterOpen && (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div className="absolute inset-0 bg-black/40" onClick={() => setFilterOpen(false)} />
              <div className="absolute right-0 top-0 bottom-0 w-72 bg-white overflow-y-auto">
                <div className="p-4">
                  <button onClick={() => setFilterOpen(false)} className="mb-4 text-sm text-slate-600">← Close</button>
                  <FilterPanel />
                </div>
              </div>
            </div>
          )}

          {/* Grid */}
          <div className="flex-1">
            <p className="text-sm text-slate-500 mb-4">{filtered.length} students found</p>
            {loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon="🔍"
                title="No students match your filters"
                message="Try adjusting your search or filters to find more teammates."
                action={<button onClick={clearFilters} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium">Clear Filters</button>}
              />
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map(student => (
                  <StudentCard
                    key={student.id}
                    student={student}
                    onSendRequest={() => setSelectedProfile(student)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedProfile && (
        <SendRequestModal
          targetProfile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onSuccess={() => setSelectedProfile(null)}
        />
      )}
    </AppLayout>
  )
}

function StudentCard({ student, onSendRequest }) {
  const skills = student.skills || []
  const visibleSkills = skills.slice(0, 5)
  const extraCount = skills.length - 5

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col">
      <div className="flex items-start gap-3 mb-3">
        <InitialsAvatar name={student.full_name} photoUrl={student.profile_photo_url} size={48} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-slate-800 truncate">{student.full_name}</h3>
            <MatchBadge pct={student.match} />
          </div>
          <p className="text-xs text-slate-500">{student.branch} · Year {student.year}</p>
          <div className="flex items-center gap-1 mt-1">
            {[1,2,3,4,5].map(s => (
              <svg key={s} width="12" height="12" viewBox="0 0 24 24" fill={s <= Math.round(student.average_rating || 0) ? '#F59E0B' : '#E2E8F0'}>
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            ))}
            <span className="text-xs text-slate-400 ml-1">{student.average_rating ? student.average_rating.toFixed(1) : 'No ratings'}</span>
          </div>
        </div>
      </div>

      {student.bio && (
        <p className="text-xs text-slate-500 line-clamp-2 mb-3">{student.bio}</p>
      )}

      <div className="flex flex-wrap gap-1.5 mb-4">
        {visibleSkills.map(s => <SkillChip key={s} skill={s} />)}
        {extraCount > 0 && (
          <span className="inline-flex items-center px-2 py-1 bg-slate-100 text-slate-500 text-xs rounded-lg font-medium">+{extraCount} more</span>
        )}
      </div>

      {!student.available_for_team && (
        <div className="mb-3 text-xs text-red-500 font-medium">❌ Not available for teams</div>
      )}

      <div className="flex gap-2 mt-auto">
        <Link to={`/profile/${student.id}`} className="flex-1 py-2 text-center border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">
          View Profile
        </Link>
        <button
          onClick={onSendRequest}
          disabled={!student.available_for_team}
          className="flex-1 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Send Request
        </button>
      </div>
    </div>
  )
}
