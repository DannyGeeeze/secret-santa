import { NavLink } from 'react-router-dom'
import { ListIcon, UserIcon, UsersIcon } from './Icons'

const tabClass = ({ isActive }) => (isActive ? 'tab active' : 'tab')

// Each screen draws its own tab bar, so the active tab's little sparkle burst
// plays every time you switch tabs.
function Sparkles() {
  return (
    <span className="tab__sparkles" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={`tab__sparkle tab__sparkle--${i}`} />
      ))}
    </span>
  )
}

function Tab({ to, end, icon, label }) {
  return (
    <NavLink to={to} end={end} className={tabClass}>
      {({ isActive }) => (
        <>
          <span className="tab__icon">
            {icon}
            {isActive && <Sparkles />}
          </span>
          {label}
        </>
      )}
    </NavLink>
  )
}

export default function TabBar() {
  return (
    <nav aria-label="Main" className="tabbar">
      <Tab to="/" end icon={<UsersIcon />} label="Groups" />
      <Tab to="/wishlist" icon={<ListIcon />} label="My wish list" />
      <Tab to="/profile" icon={<UserIcon />} label="Profile" />
    </nav>
  )
}
