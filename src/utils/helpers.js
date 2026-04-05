export function calculateMatch(mySkills, theirSkills) {
  if (!mySkills || !theirSkills || !mySkills.length || !theirSkills.length) return 0
  const allSkills = [...new Set([...mySkills, ...theirSkills])]
  const vecA = allSkills.map(s => mySkills.includes(s) ? 1 : 0)
  const vecB = allSkills.map(s => theirSkills.includes(s) ? 1 : 0)
  const dot = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0)
  const magA = Math.sqrt(vecA.reduce((s, a) => s + a * a, 0))
  const magB = Math.sqrt(vecB.reduce((s, b) => s + b * b, 0))
  if (magA === 0 || magB === 0) return 0
  return Math.round((dot / (magA * magB)) * 100)
}

export function timeAgo(timestamp) {
  const now = new Date()
  const past = new Date(timestamp)
  const diff = Math.floor((now - past) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`
  return past.toLocaleDateString()
}

export function getInitials(name) {
  if (!name) return '?'
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
}

export function getAvatarColor(name) {
  if (!name) return '#2563EB'
  const colors = [
    '#2563EB', '#7C3AED', '#DB2777', '#DC2626',
    '#D97706', '#16A34A', '#0891B2', '#4F46E5'
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}

export const SKILLS_DATA = {
  'Programming Languages': ['Python', 'Java', 'C', 'C++', 'JavaScript', 'TypeScript', 'R', 'MATLAB', 'Go', 'Rust'],
  'Web Development': ['React', 'Angular', 'Vue.js', 'Next.js', 'HTML/CSS', 'Bootstrap', 'Tailwind CSS', 'Node.js', 'Express.js', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'PHP', 'Laravel'],
  'Mobile Development': ['Flutter', 'React Native', 'Android (Java/Kotlin)', 'iOS (Swift)'],
  'Data & AI': ['Machine Learning', 'Deep Learning', 'Data Science', 'NLP', 'Computer Vision', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy', 'Scikit-learn', 'Power BI', 'Tableau'],
  'Database & Cloud': ['MySQL', 'PostgreSQL', 'MongoDB', 'Firebase', 'Supabase', 'Redis', 'AWS', 'Azure', 'Google Cloud', 'Docker', 'Kubernetes'],
  'Other Tools': ['Git', 'GitHub', 'Figma', 'Adobe XD', 'Linux', 'Raspberry Pi', 'Arduino', 'IoT', 'Embedded Systems', 'Cybersecurity', 'Networking', 'Blockchain']
}

export const PROJECT_TYPES = ['Hackathon', 'Mini Project', 'Major Project', 'Research', 'Internship']

export const PROJECT_TYPE_COLORS = {
  'Hackathon': 'bg-purple-100 text-purple-700',
  'Mini Project': 'bg-blue-100 text-blue-700',
  'Major Project': 'bg-green-100 text-green-700',
  'Research': 'bg-orange-100 text-orange-700',
  'Internship': 'bg-teal-100 text-teal-700',
}
