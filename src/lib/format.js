export function initials(nameOrEmail) {
  const parts = (nameOrEmail || '').split('@')[0].split(/[\s._-]+/).filter(Boolean) // ignore an email's domain
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

export function firstName(name) {
  return (name || '').trim().split(/\s+/)[0] || name
}

// Dates are stored as 'YYYY-MM-DD'; show them as "Dec 24".
export function shortDate(iso) {
  if (!iso) return ''
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export function money(n) {
  return `$${Number(n).toLocaleString('en-US')}`
}

// Avatar colors from the design's member list.
const AVATAR_COLORS = ['#1F5136', '#B3261E', '#2B4C9B', '#8E2B4F', '#8A5A00', '#6B645C']
export function avatarColor(id) {
  let h = 0
  for (const ch of id || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}
