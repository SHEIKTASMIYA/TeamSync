import { getInitials, getAvatarColor } from '../utils/helpers'

// InitialsAvatar
export function InitialsAvatar({ name, size = 40, photoUrl, className = '' }) {
  const initials = getInitials(name)
  const color = getAvatarColor(name)
  const style = { width: size, height: size, backgroundColor: color, fontSize: size * 0.38 }

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover flex-shrink-0 ${className}`}
      />
    )
  }

  return (
    <div
      style={style}
      className={`rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 ${className}`}
    >
      {initials}
    </div>
  )
}

// SkillChip
export function SkillChip({ skill, variant = 'default', onClick, selected }) {
  const variants = {
    default: 'bg-slate-100 text-slate-700 border border-slate-200',
    selected: 'bg-primary text-white border border-primary',
    complementary: 'bg-teal-50 text-teal-700 border border-teal-200',
    common: 'bg-green-50 text-green-700 border border-green-200',
  }

  const activeVariant = selected ? 'selected' : variant

  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ${variants[activeVariant]} ${onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
    >
      {skill}
    </span>
  )
}

// MatchBadge
export function MatchBadge({ pct }) {
  const color = pct >= 70 ? 'bg-green-100 text-green-700' : pct >= 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'
  const emoji = pct >= 70 ? '🔥' : pct >= 40 ? '✨' : ''
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${color}`}>
      {pct}% Match {emoji}
    </span>
  )
}

// SkeletonCard
export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-5 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 bg-slate-200 rounded-full" />
        <div className="flex-1">
          <div className="h-4 bg-slate-200 rounded w-2/3 mb-2" />
          <div className="h-3 bg-slate-200 rounded w-1/2" />
        </div>
      </div>
      <div className="space-y-2 mb-4">
        <div className="h-3 bg-slate-200 rounded w-full" />
        <div className="h-3 bg-slate-200 rounded w-5/6" />
      </div>
      <div className="flex gap-2">
        <div className="h-6 bg-slate-200 rounded-lg w-16" />
        <div className="h-6 bg-slate-200 rounded-lg w-16" />
        <div className="h-6 bg-slate-200 rounded-lg w-16" />
      </div>
    </div>
  )
}

// StarRating
export function StarRating({ rating = 0, size = 16 }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(star => (
        <svg key={star} width={size} height={size} viewBox="0 0 24 24" fill={star <= Math.round(rating) ? '#F59E0B' : '#E2E8F0'}>
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </div>
  )
}

// TimeAgo
export function TimeAgo({ timestamp }) {
  const now = new Date()
  const past = new Date(timestamp)
  const diff = Math.floor((now - past) / 1000)
  let label = ''
  if (diff < 60) label = `${diff}s ago`
  else if (diff < 3600) label = `${Math.floor(diff / 60)}m ago`
  else if (diff < 86400) label = `${Math.floor(diff / 3600)}h ago`
  else label = `${Math.floor(diff / 86400)}d ago`
  return <span className="text-slate-400 text-xs">{label}</span>
}

// EmptyState
export function EmptyState({ icon = '📭', title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-slate-700 mb-2">{title}</h3>
      <p className="text-slate-500 text-sm max-w-xs">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ConfirmDialog
export function ConfirmDialog({ isOpen, title, message, onConfirm, onCancel, confirmLabel = 'Confirm', danger = false }) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold text-slate-800 mb-2">{title}</h3>
        <p className="text-slate-600 text-sm mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button onClick={onCancel} className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-sm">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg font-medium text-sm text-white ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-primary hover:bg-blue-700'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
