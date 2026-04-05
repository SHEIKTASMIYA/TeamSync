import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

function Navbar() {
  const [open, setOpen] = useState(false)
  return (
    <nav className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md border-b border-slate-100 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-sm">T</div>
          <span className="font-bold text-slate-800 text-lg">TeamSync</span>
        </Link>
        <div className="hidden md:flex items-center gap-6">
          <Link to="/" className="text-sm text-slate-600 hover:text-primary font-medium">Home</Link>
          <Link to="/projects" className="text-sm text-slate-600 hover:text-primary font-medium">Projects</Link>
          <Link to="/faculty" className="text-sm text-slate-600 hover:text-primary font-medium">Faculty</Link>
          <Link to="/login" className="text-sm text-slate-600 hover:text-primary font-medium">Login</Link>
          <Link to="/register" className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            Register
          </Link>
        </div>
        <button className="md:hidden p-2 rounded-lg text-slate-600" onClick={() => setOpen(!open)}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={open ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>
      </div>
      {open && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 py-3 space-y-2">
          {[['/', 'Home'], ['/projects', 'Projects'], ['/faculty', 'Faculty'], ['/login', 'Login'], ['/register', 'Register']].map(([to, label]) => (
            <Link key={to} to={to} onClick={() => setOpen(false)} className="block py-2 text-sm text-slate-700 font-medium">{label}</Link>
          ))}
        </div>
      )}
    </nav>
  )
}

function StatCounter({ value, label, loading }) {
  return (
    <div className="text-center">
      {loading ? (
        <div className="h-10 w-24 bg-slate-200 rounded-lg animate-pulse mx-auto mb-2" />
      ) : (
        <div className="text-4xl font-extrabold text-primary mb-1">{value?.toLocaleString() ?? '—'}</div>
      )}
      <div className="text-slate-600 text-sm font-medium">{label}</div>
    </div>
  )
}

export default function LandingPage() {
  const [stats, setStats] = useState({ students: null, projects: null, teams: null })
  const [statsLoading, setStatsLoading] = useState(true)

  useEffect(() => {
    async function fetchStats() {
      const [s, p, t] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('projects').select('*', { count: 'exact', head: true }),
        supabase.from('team_requests').select('*', { count: 'exact', head: true }).eq('status', 'accepted'),
      ])
      setStats({ students: s.count, projects: p.count, teams: t.count })
      setStatsLoading(false)
    }
    fetchStats()
  }, [])

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="pt-24 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-block bg-blue-50 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-6 uppercase tracking-wider">
            AI-Powered Team Formation
          </span>
          <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 leading-tight mb-6">
            Stop Searching.<br />
            <span className="text-primary">Start Building.</span>
          </h1>
          <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            TeamSync uses AI to match you with the perfect project teammates based on your real skills — in seconds.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="w-full sm:w-auto px-8 py-4 bg-primary text-white rounded-xl font-semibold text-base hover:bg-blue-700 transition-all hover:shadow-lg hover:-translate-y-0.5">
              Get Started Free →
            </Link>
            <Link to="/projects" className="w-full sm:w-auto px-8 py-4 border-2 border-slate-200 text-slate-700 rounded-xl font-semibold text-base hover:border-primary hover:text-primary transition-all">
              Browse Projects
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 bg-slate-50 border-y border-slate-100">
        <div className="max-w-3xl mx-auto px-4 grid grid-cols-3 gap-8">
          <StatCounter value={stats.students} label="Students Registered" loading={statsLoading} />
          <StatCounter value={stats.projects} label="Projects Posted" loading={statsLoading} />
          <StatCounter value={stats.teams} label="Teams Formed" loading={statsLoading} />
        </div>
      </section>

      {/* Steps */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-3">How It Works</h2>
            <p className="text-slate-500">Three simple steps to find your perfect team</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: '01', title: 'Create your skill profile', desc: 'Set up your profile with your skills, year, and branch. Upload a photo and link your GitHub.' },
              { step: '02', title: 'Post or browse projects', desc: 'Post your own project or browse open projects from other students. Filter by type, skills, and deadlines.' },
              { step: '03', title: 'Get AI-matched teammates instantly', desc: 'Our cosine similarity AI ranks potential teammates by match %. Send a request in one click.' },
            ].map(item => (
              <div key={item.step} className="bg-white rounded-xl p-6 border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                  <span className="text-primary font-extrabold text-sm">{item.step}</span>
                </div>
                <h3 className="font-bold text-slate-800 mb-2">{item.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-10 px-4 text-center text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-6 h-6 bg-primary rounded flex items-center justify-center text-white font-bold text-xs">T</div>
          <span className="text-white font-semibold">TeamSync</span>
        </div>
        <p>© {new Date().getFullYear()} TeamSync. AI-powered student team formation platform.</p>
        <p className="mt-2 text-xs text-slate-500 uppercase tracking-widest font-semibold">DEVELOPED BY <span className="text-primary">SHEIK TASMIYA</span> • 2ND YEAR • CSE</p>
      </footer>
    </div>
  )
}
