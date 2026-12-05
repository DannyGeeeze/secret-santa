import { useState } from 'react'
import { Link } from 'react-router-dom'
import Snow from '../components/Snow'
import TabBar from '../components/TabBar'
import { ChevronRightIcon, FileTextIcon, ListIcon, LogOutIcon, ShieldIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { initials } from '../lib/format'

// Profile — not in the design files; README asks for sign out plus
// Terms / Privacy links. Built in the same style as Home.
export default function Profile() {
  const { user, signOut } = useAuth()
  const [photoFailed, setPhotoFailed] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const name = user.displayName || user.email || 'You'

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await signOut()
    } catch {
      setSigningOut(false)
    }
  }

  return (
    <div className="screen home">
      <Snow variant="top" />

      <main className="home__body profile">
        <header className="home__greeting">
          <span className="home__hello">Signed in with Google</span>
          <h1 className="h-display home__title">Profile</h1>
        </header>

        <section className="card profile-card" aria-label="Your account">
          {user.photoURL && !photoFailed ? (
            <img
              className="profile-card__photo"
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setPhotoFailed(true)}
            />
          ) : (
            <div className="profile-card__photo profile-card__initials" aria-hidden="true">
              {initials(name)}
            </div>
          )}
          <div className="profile-card__who">
            <span className="profile-card__name">{name}</span>
            {user.email && user.email !== name && <span className="profile-card__email">{user.email}</span>}
          </div>
        </section>

        <nav className="card link-list" aria-label="More">
          <LinkRow to="/wishlist" icon={<ListIcon size={20} />} label="My wish list" />
          <LinkRow to="/privacy" icon={<ShieldIcon />} label="Privacy" />
          <LinkRow to="/terms" icon={<FileTextIcon />} label="Terms" />
        </nav>

        <button type="button" className="action-btn action-btn--white profile__signout" onClick={handleSignOut} disabled={signingOut}>
          <LogOutIcon />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </main>

      <TabBar />
    </div>
  )
}

function LinkRow({ to, icon, label }) {
  return (
    <Link to={to} className="link-row">
      <span className="link-row__icon">{icon}</span>
      <span className="link-row__label">{label}</span>
      <ChevronRightIcon />
    </Link>
  )
}
