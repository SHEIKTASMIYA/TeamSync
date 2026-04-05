import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

const BRANCHES = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'IT']
const YEARS = [{ label: '1st Year', val: '1' }, { label: '2nd Year', val: '2' }, { label: '3rd Year', val: '3' }, { label: '4th Year', val: '4' }]

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '', branch: '', year: '', rollNumber: '' })
  const [errors, setErrors] = useState({})
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const set = (field, val) => setForm(f => ({ ...f, [field]: val }))

  function validate() {
    const e = {}
    if (!form.fullName.trim()) e.fullName = 'Full name is required'
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Valid email is required'
    if (!form.password || form.password.length < 8) e.password = 'Password must be at least 8 characters'
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    if (!form.branch) e.branch = 'Please select your branch'
    if (!form.year) e.year = 'Please select your year'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      // 1. Bypass the GoTrue signup endpoint completely to avoid Email Rate Limits
      // This calls our secure remote function to directly insert the user and profile
      const { error: rpcError } = await supabase.rpc('bypass_signup', {
        p_email: form.email,
        p_password: form.password,
        p_full_name: form.fullName.trim(),
        p_branch: form.branch,
        p_year: parseInt(form.year),
        p_roll_number: form.rollNumber.trim() || null
      });

      if (rpcError) {
        if (rpcError.message.includes('unique constraint') || rpcError.message.includes('already exists')) {
          setErrors({ email: 'This email or roll number is already registered. Try logging in.' })
        } else {
          toast.error(rpcError.message)
        }
        return
      }

      // 2. Silently log the user in now that their account exists in the database
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      })

      if (signInError) {
        toast.error('Account created, but could not login automatically. Please Try logging in.')
        return
      }

      toast.success('Account created! Complete your profile.')
      navigate('/setup-profile')
    } catch (err) {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const renderField = ({ label, name, type = 'text', children, placeholder }) => (
    <div key={name}>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      {children || (
        <input
          type={type}
          value={form[name]}
          onChange={e => set(name, e.target.value)}
          placeholder={placeholder}
          className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${errors[name] ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
        />
      )}
      {errors[name] && <p className="mt-1 text-xs text-red-500">{errors[name]}</p>}
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center text-white font-bold">T</div>
            <span className="font-bold text-slate-800 text-xl">TeamSync</span>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
          <p className="text-slate-500 text-sm mt-1">Join thousands of students building amazing projects</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {renderField({ label: "Full Name", name: "fullName", placeholder: "John Doe" })}
            {renderField({ label: "Email Address", name: "email", type: "email", placeholder: "john@college.edu" })}

            {renderField({
              label: "Password",
              name: "password",
              children: (
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => set('password', e.target.value)}
                    placeholder="Min 8 characters"
                    className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 pr-12 ${errors.password ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-3 text-slate-400 text-sm">
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
              )
            })}

            {renderField({
              label: "Confirm Password",
              name: "confirmPassword",
              children: (
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={e => set('confirmPassword', e.target.value)}
                  placeholder="Re-enter password"
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${errors.confirmPassword ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
                />
              )
            })}

            <div className="grid grid-cols-2 gap-4">
              {renderField({
                label: "Branch",
                name: "branch",
                children: (
                  <select
                    value={form.branch}
                    onChange={e => set('branch', e.target.value)}
                    className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${errors.branch ? 'border-red-400' : 'border-slate-200'}`}
                  >
                    <option value="">Select</option>
                    {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                )
              })}

              {renderField({
                label: "Year",
                name: "year",
                children: (
                  <select
                    value={form.year}
                    onChange={e => set('year', e.target.value)}
                    className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 ${errors.year ? 'border-red-400' : 'border-slate-200'}`}
                  >
                    <option value="">Select</option>
                    {YEARS.map(y => <option key={y.val} value={y.val}>{y.label}</option>)}
                  </select>
                )
              })}
            </div>

            {renderField({ label: "Roll Number (optional)", name: "rollNumber", placeholder: "22CS001" })}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-primary text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 mt-2"
            >
              {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account...</> : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
