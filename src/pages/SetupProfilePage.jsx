import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import SkillSelector from '../components/SkillSelector'
import toast from 'react-hot-toast'

export default function SetupProfilePage() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)

  const [bio, setBio] = useState('')
  const [github, setGithub] = useState('')
  const [linkedin, setLinkedin] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [skills, setSkills] = useState([])
  const [available, setAvailable] = useState(true)

  function handlePhoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setPhotoFile(file)
    const reader = new FileReader()
    reader.onload = ev => setPhotoPreview(ev.target.result)
    reader.readAsDataURL(file)
  }

  async function handleFinish() {
    if (skills.length < 3) { toast.error('Select at least 3 skills'); return }
    setLoading(true)
    try {
      let photoUrl = null
      if (photoFile && user) {
        const ext = photoFile.name.split('.').pop()
        const { data, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(`${user.id}.${ext}`, photoFile, { upsert: true })
        if (!uploadError) {
          const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(`${user.id}.${ext}`)
          photoUrl = urlData.publicUrl
        }
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          bio: bio.trim(),
          github_url: github.trim() || null,
          linkedin_url: linkedin.trim() || null,
          profile_photo_url: photoUrl,
          skills,
          available_for_team: available,
        })
        .eq('user_id', user.id)

      if (error) throw error
      await refreshProfile()
      toast.success('Profile setup complete! 🎉')
      navigate('/dashboard')
    } catch (err) {
      toast.error('Failed to save profile. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const steps = ['Basic Info', 'Skills', 'Availability']

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8 pt-6">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-sm">T</div>
            <span className="font-bold text-slate-800 text-lg">TeamSync</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Complete your profile</h1>
          <p className="text-slate-500 text-sm mt-1">Step {step} of 3 — {steps[step - 1]}</p>
        </div>

        {/* Progress bar */}
        <div className="flex gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={i} className={`flex-1 h-2 rounded-full transition-all ${i + 1 <= step ? 'bg-primary' : 'bg-slate-200'}`} />
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Basic Information</h2>

              {/* Photo */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Profile Photo (optional)</label>
                <div className="flex items-center gap-4">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" className="w-16 h-16 rounded-full object-cover border-2 border-primary" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-2xl">👤</div>
                  )}
                  <label className="cursor-pointer px-4 py-2 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 font-medium">
                    Choose Photo
                    <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Bio <span className="text-slate-400 font-normal">({bio.length}/300)</span>
                </label>
                <textarea
                  value={bio}
                  onChange={e => e.target.value.length <= 300 && setBio(e.target.value)}
                  rows={4}
                  placeholder="Tell others about yourself, your interests, and what you're looking to build..."
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">GitHub URL</label>
                <input
                  type="url"
                  value={github}
                  onChange={e => setGithub(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">LinkedIn URL</label>
                <input
                  type="url"
                  value={linkedin}
                  onChange={e => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              <button onClick={() => setStep(2)} className="w-full py-3.5 bg-primary text-white rounded-xl font-semibold hover:bg-blue-700 transition-all">
                Next: Select Skills →
              </button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Select Your Skills</h2>
              <SkillSelector selected={skills} onChange={setSkills} />
              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(1)} className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50">
                  ← Back
                </button>
                <button
                  onClick={() => { if (skills.length < 3) { toast.error('Select at least 3 skills'); return } setStep(3) }}
                  className="flex-1 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-blue-700 transition-all"
                >
                  Next: Availability →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-800 mb-4">Team Availability</h2>

              <div className="p-5 bg-slate-50 rounded-xl">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-semibold text-slate-800">Open to team requests</p>
                    <p className="text-sm text-slate-500 mt-0.5">Let others know you're available to collaborate</p>
                  </div>
                  <button
                    onClick={() => setAvailable(!available)}
                    className={`relative w-14 h-7 rounded-full transition-colors ${available ? 'bg-primary' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${available ? 'translate-x-8' : 'translate-x-1'}`} />
                  </button>
                </div>
                <div className={`text-sm rounded-lg p-3 ${available ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                  {available
                    ? '✅ Great! Other students will be able to send you team requests.'
                    : '⏸️ You won\'t appear in teammate searches. You can change this anytime.'}
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="flex-1 py-3 border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50">
                  ← Back
                </button>
                <button
                  onClick={handleFinish}
                  disabled={loading}
                  className="flex-1 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
                >
                  {loading ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</> : '🎉 Complete Setup'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
