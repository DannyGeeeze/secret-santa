import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Snow from '../components/Snow'
import { ScreenMessage } from '../components/Bits'
import { ChevronLeftIcon, LockIcon, ShoppingBagIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { drawFromHat, getMyPerson, watchGroup, watchMyPerson, watchMySeat } from '../lib/groups'
import { watchReceiverWishes } from '../lib/wishlist'
import { markRevealed } from '../lib/revealed'
import { firstName, initials, money, shortDate } from '../lib/format'

const ACCENT = '#C8302A'
const OPEN_DELAY_MS = 1250 // wiggle → lid off → box drops, then the card pops in
const CONFETTI_COLORS = ['#F2C94C', '#FFFFFF', '#C8302A', '#8FD1A8']

// Same deterministic burst as the design's renderVals().
function makeConfetti() {
  const out = []
  for (let i = 0; i < 36; i++) {
    const r = (n) => {
      const x = Math.sin(i * 91.7 + n * 13.1) * 9999
      return x - Math.floor(x)
    }
    out.push({
      left: (10 + r(1) * 80).toFixed(1) + '%',
      color: CONFETTI_COLORS[i % 4],
      delay: (r(2) * 0.25).toFixed(2) + 's',
      dir: ['l', 'r', 's'][i % 3],
    })
  }
  return out
}

const CONFETTI = makeConfetti()

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Reveal.html — tap-to-unwrap gift → your person.
// With the hat: your first tap draws your seat, then the gift unwraps as soon
// as the person after you in the circle is known.
export default function Reveal() {
  const { id } = useParams()
  const { user } = useAuth()
  const [group, setGroup] = useState(undefined) // undefined = loading, null = missing
  const [seat, setSeat] = useState(undefined) // undefined = loading, null = not drawn yet
  const [person, setPerson] = useState(undefined) // undefined = loading, null = seat after yours still empty
  const [error, setError] = useState(null)
  const [drawing, setDrawing] = useState(false)
  const [drawError, setDrawError] = useState(null)
  const [phase, setPhase] = useState('closed') // closed → opening → open
  const [wishes, setWishes] = useState(undefined) // undefined = loading
  const timer = useRef(null)

  const isMember = group?.memberIds?.includes(user.uid)
  const drawn = group?.status === 'drawn'
  const memberCount = group?.memberCount

  useEffect(() => watchGroup(id, setGroup, () => setError('load')), [id])

  useEffect(() => {
    if (!isMember || !drawn) return
    return watchMySeat(id, user.uid, setSeat, () => setError('load'))
  }, [id, user.uid, isMember, drawn])

  useEffect(() => {
    if (seat == null || !memberCount) return
    return watchMyPerson(id, seat, memberCount, setPerson, () => setError('load'))
  }, [id, seat, memberCount])

  const receiverId = person?.uid
  useEffect(() => {
    if (!receiverId) return
    // Keeps updating, so edits they make after the draw show up here.
    return watchReceiverWishes(id, receiverId, setWishes, () => setWishes([]))
  }, [id, receiverId])

  useEffect(() => () => clearTimeout(timer.current), [])

  function startOpening() {
    markRevealed(user.uid, id) // so Home and the group page say "Name already pulled"
    if (prefersReducedMotion()) {
      setPhase('open')
      return
    }
    setPhase('opening')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setPhase('open'), OPEN_DELAY_MS)
  }

  async function handleTap() {
    if (phase !== 'closed' || drawing) return
    if (person) {
      startOpening()
      return
    }
    if (seat !== null) return // drawn, still waiting for the seat after yours
    setDrawing(true)
    setDrawError(null)
    try {
      const mySeat = await drawFromHat(id, user, memberCount)
      // If your person has already drawn, unwrap right away.
      if (await getMyPerson(id, mySeat, memberCount).catch(() => null)) startOpening()
    } catch (err) {
      setDrawError(err.message)
    } finally {
      setDrawing(false)
    }
  }

  if (error)
    return (
      <Shell groupId={id}>
        <ScreenMessage title="Couldn’t load your person">Check your connection and try again.</ScreenMessage>
      </Shell>
    )
  if (group === undefined) return <Shell groupId={id} />
  if (group === null)
    return (
      <Shell groupId={id}>
        <ScreenMessage title="Group not found">It may have been removed, or the link is wrong.</ScreenMessage>
      </Shell>
    )
  if (!isMember) return group.fromCache ? <Shell groupId={id} /> : <Navigate to={`/join/${group.code}`} replace />
  if (!drawn)
    return (
      <Shell groupId={id} group={group}>
        <ScreenMessage title="Names aren’t drawn yet">
          {group.organizerId === user.uid
            ? 'Draw names from the group page once everyone has joined.'
            : `You can unwrap your person once ${firstName(group.organizerName)} draws names.`}
        </ScreenMessage>
      </Shell>
    )
  if (seat === undefined || (seat !== null && person === undefined)) return <Shell groupId={id} group={group} />

  const opening = phase === 'opening'
  const name = person?.name ?? ''
  const waiting = seat !== null && person === null
  const drawnCount = group.drawnCount ?? 0
  const hint = drawing
    ? 'Drawing from the hat…'
    : seat === null
      ? 'Tap to draw from the hat'
      : waiting
        ? 'Waiting for others to draw'
        : 'Tap to unwrap'

  return (
    <main className="screen reveal">
      <Snow variant="top" />
      <Header groupId={id} group={group} />

      <h1 className="h-display reveal__title">You’re Secret Santa for…</h1>

      {phase !== 'open' ? (
        <button
          type="button"
          className="gift"
          onClick={handleTap}
          disabled={drawing || waiting}
          aria-label={hint}
        >
          <div className={`gift__body${opening || drawing ? ' is-wiggling' : ''}`} aria-hidden="true">
            <div className={`gift__lid-wrap${opening ? ' is-flying' : ''}`}>
              <div className="gift__bow">
                <span className="gift__loop gift__loop--l" />
                <span className="gift__loop gift__loop--r" />
              </div>
              <div className="gift__lid" style={{ background: ACCENT }}>
                <span className="gift__ribbon" />
              </div>
            </div>
            <div className={`gift__box${opening ? ' is-dropping' : ''}`} style={{ background: ACCENT }}>
              <span className="gift__ribbon" />
            </div>
          </div>
          <span className="gift__hint" style={{ opacity: opening ? 0 : 1 }}>
            <ShoppingBagIcon />
            {hint}
          </span>
        </button>
      ) : null}

      {phase !== 'open' && waiting && (
        <p className="reveal__waiting" role="status">
          You’re in! Your person appears here as soon as a few more people draw. {drawnCount} of {group.memberCount}{' '}
          have drawn so far.
        </p>
      )}
      {phase !== 'open' && drawError && (
        <p className="signin__error" role="alert">
          {drawError}
        </p>
      )}

      {phase === 'open' && (
        <>
          <div className="confetti-layer" aria-hidden="true">
            {CONFETTI.map((c, i) => (
              <span
                key={i}
                className={`confetti confetti--${c.dir}`}
                style={{ left: c.left, background: c.color, animationDelay: c.delay }}
              />
            ))}
          </div>
          <section className="person-card" aria-live="polite">
            <div className="person-card__head">
              <div className="person-card__avatar" style={{ background: ACCENT }} aria-hidden="true">
                {initials(name)}
              </div>
              <div className="person-card__who">
                <span className="person-card__name">{name}</span>
                <span className="person-card__budget">Spend up to {money(group.budget)}</span>
              </div>
            </div>

            <div className="person-card__wishes">
              <h2 className="person-card__label">{firstName(name)}’s wish list</h2>
              {wishes === undefined ? null : wishes.length === 0 ? (
                <p className="person-card__empty">
                  {firstName(name)} hasn’t added any ideas yet. Check back later, or go with something thoughtful under{' '}
                  {money(group.budget)}.
                </p>
              ) : (
                <ul className="wish-list">
                  {wishes.map((w, i) => (
                    <li key={`${i}-${w}`} className="wish">
                      <span className="wish__dot" style={{ background: ACCENT }} aria-hidden="true" />
                      <span className="wish__text">{w}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Back to the group, replacing this page so Back doesn't reopen it. */}
            <Link to={`/group/${id}`} replace className="person-card__ok">
              OK
            </Link>
          </section>
        </>
      )}

      <div style={{ flexGrow: 1 }} />

      <p className="reveal__secret">
        <LockIcon />
        Shh — only you can see this.
      </p>
    </main>
  )
}

function Header({ groupId, group }) {
  return (
    <div className="reveal__top">
      <Link to={`/group/${groupId}`} aria-label="Back" className="back-btn back-btn--glass">
        <ChevronLeftIcon color="#FFFFFF" />
      </Link>
      {group && (
        <span className="reveal__context">
          {group.name}
          {group.exchangeDate && ` · Exchange ${shortDate(group.exchangeDate)}`}
        </span>
      )}
    </div>
  )
}

function Shell({ groupId, group, children }) {
  return (
    <main className="screen reveal">
      <Snow variant="top" />
      <Header groupId={groupId} group={group} />
      {children}
    </main>
  )
}
