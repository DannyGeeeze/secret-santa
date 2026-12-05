import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Snow from '../components/Snow'
import TabBar from '../components/TabBar'
import { ScreenMessage } from '../components/Bits'
import { ArrowRightIcon, CheckIcon, GiftIcon, LogInIcon, PlusIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { watchMyGroups } from '../lib/groups'
import { watchRevealed } from '../lib/revealed'
import { initials, money, shortDate } from '../lib/format'

function greeting(date = new Date()) {
  const h = date.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

// Tapping the card opens the group (members etc.); the strip at the bottom
// goes straight to your gift.
function DrawnCard({ group, revealed }) {
  return (
    <div className="group-card group-card--drawn">
      <Link to={`/group/${group.id}`} className="group-card__main">
        <div className="group-card__top">
          <span className="pill">{(group.drawnCount ?? 0) >= group.memberCount ? 'Names drawn' : 'Hat is open'}</span>
          {group.exchangeDate && <span className="group-card__date">Exchange {shortDate(group.exchangeDate)}</span>}
        </div>
        <div className="group-card__info">
          <span className="group-card__name">{group.name}</span>
          <span className="group-card__meta">
            {group.memberCount} members · {money(group.budget)} limit
          </span>
        </div>
      </Link>
      {revealed ? (
        <Link to={`/group/${group.id}/reveal`} className="group-card__cta group-card__cta--done">
          <span className="group-card__done">
            <CheckIcon size={18} />
            Name already pulled
          </span>
          <span className="group-card__again">View again</span>
        </Link>
      ) : (
        <Link to={`/group/${group.id}/reveal`} className="group-card__cta">
          <span>See who you got</span>
          <ArrowRightIcon />
        </Link>
      )}
    </div>
  )
}

function WaitingCard({ group }) {
  return (
    <Link to={`/group/${group.id}`} className="group-card group-card--waiting">
      <div className="group-card__top">
        <span className="pill">Waiting to draw</span>
        {group.exchangeDate && <span className="group-card__date">Exchange {shortDate(group.exchangeDate)}</span>}
      </div>
      <div className="group-card__info">
        <span className="group-card__name">{group.name}</span>
        <span className="group-card__meta">
          {group.memberCount} joined · {money(group.budget)} limit{group.drawDate ? ` · Draw ${shortDate(group.drawDate)}` : ''}
        </span>
      </div>
    </Link>
  )
}

function EmptyState() {
  return (
    <div className="empty-card">
      <div className="brand__mark" aria-hidden="true">
        <GiftIcon size={24} />
      </div>
      <span className="empty-card__title">No groups yet</span>
      <p className="empty-card__text">Join with the code your organizer shared, or start a group and invite everyone.</p>
    </div>
  )
}

// Groups.html — Home: your groups, join / create, bottom tabs
export default function Home() {
  const { user } = useAuth()
  const [groups, setGroups] = useState(null) // null = loading
  const [error, setError] = useState(false)
  const [revealed, setRevealed] = useState(() => new Set())

  useEffect(() => watchRevealed(user.uid, setRevealed), [user.uid])

  useEffect(
    () =>
      watchMyGroups(
        user.uid,
        (g) => {
          setGroups(g)
          setError(false)
        },
        () => setError(true),
      ),
    [user.uid],
  )

  return (
    <div className="screen home">
      <Snow variant="top" />

      <main className="home__body">
        <header className="home__header">
          <div className="home__greeting">
            <span className="home__hello">{greeting()}</span>
            <h1 className="h-display home__title">Your groups</h1>
          </div>
          <Link to="/profile" aria-label="Profile" className="avatar-btn">
            {initials(user.displayName || user.email)}
          </Link>
        </header>

        {error && <ScreenMessage title="Couldn’t load your groups">Check your connection and try again.</ScreenMessage>}
        {groups?.length === 0 && !error && <EmptyState />}
        {groups?.map((g) =>
          g.status === 'drawn' ? <DrawnCard key={g.id} group={g} revealed={revealed.has(g.id)} /> : <WaitingCard key={g.id} group={g} />,
        )}

        <div className="home__actions">
          <Link to="/join" className="action-btn action-btn--gold">
            <LogInIcon />
            Join with code
          </Link>
          <Link to="/new" className="action-btn action-btn--white">
            <PlusIcon />
            New group
          </Link>
        </div>
      </main>

      <TabBar />
    </div>
  )
}
