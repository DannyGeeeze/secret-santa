import { Link } from 'react-router-dom'
import { ChevronLeftIcon } from './Icons'

export function BackButton({ to = '/' }) {
  return (
    <Link to={to} aria-label="Back" className="back-btn">
      <ChevronLeftIcon />
    </Link>
  )
}

// Small label/value tile used on Join (sand) and Group (white).
export function Stat({ label, value, tone = 'sand' }) {
  return (
    <div className={`stat stat--${tone}`}>
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
    </div>
  )
}

export function ScreenMessage({ title, children }) {
  return (
    <div className="msg-card">
      {title && <span className="msg-card__title">{title}</span>}
      {children && <p className="msg-card__text">{children}</p>}
    </div>
  )
}
