import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import Snow from '../components/Snow'
import { BackButton, ScreenMessage, Stat } from '../components/Bits'
import { ArrowRightIcon, CheckIcon, PencilIcon, ShareIcon, ShuffleIcon, XIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { MIN_MEMBERS, formatCode, openHat, removeMember, watchGroup, watchMembers, watchMySeat } from '../lib/groups'
import { watchRevealed } from '../lib/revealed'
import { avatarColor, firstName, initials, money, shortDate } from '../lib/format'

const COLLAPSED_COUNT = 4

// Group.html — Group detail, members, organizer's "Draw names now"
export default function Group() {
  const { id } = useParams()
  const { user } = useAuth()
  const [group, setGroup] = useState(undefined) // undefined = loading, null = missing
  const [members, setMembers] = useState([])
  const [error, setError] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const [inviteNote, setInviteNote] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [drawError, setDrawError] = useState(null)
  const [mySeat, setMySeat] = useState(undefined) // null = you haven't drawn yet
  const [revealed, setRevealed] = useState(false) // you've already unwrapped your gift here
  const [removing, setRemoving] = useState(null) // member being removed, or null
  const [removeBusy, setRemoveBusy] = useState(false)
  const [removeError, setRemoveError] = useState(null)

  // Right after joining, this phone's cached copy of the group may not list you
  // yet; trust the Join screen and show the group straight away.
  const justJoined = useLocation().state?.joined === id
  const isMember = group?.memberIds?.includes(user.uid) || (justJoined && group != null)

  useEffect(() => watchGroup(id, setGroup, () => setError('load')), [id])
  useEffect(() => watchRevealed(user.uid, (ids) => setRevealed(ids.has(id))), [user.uid, id])

  useEffect(() => {
    if (!isMember) return
    return watchMembers(id, setMembers, () => setError('load'))
  }, [id, isMember])

  const hatOpen = group?.status === 'drawn'
  useEffect(() => {
    if (!isMember || !hatOpen) return
    return watchMySeat(id, user.uid, setMySeat, () => setMySeat(null))
  }, [id, user.uid, isMember, hatOpen])

  if (error)
    return (
      <Shell>
        <ScreenMessage title="Couldn’t load this group">Check your connection and try again.</ScreenMessage>
      </Shell>
    )
  if (group === undefined) return <Shell />
  if (group === null)
    return (
      <Shell>
        <ScreenMessage title="Group not found">It may have been removed, or the link is wrong.</ScreenMessage>
      </Shell>
    )
  // Not a member (e.g. opened a shared group link): go to the join preview.
  // Wait for the server first: right after joining, the cached copy is stale.
  if (!isMember) return group.fromCache ? <Shell /> : <Navigate to={`/join/${group.code}`} replace />

  const isOrganizer = group.organizerId === user.uid
  const drawn = group.status === 'drawn'
  const canDraw = isOrganizer && !drawn && group.memberCount >= MIN_MEMBERS

  async function handleDraw() {
    setDrawing(true)
    setDrawError(null)
    try {
      await openHat(group.id)
      setConfirming(false)
    } catch (err) {
      setDrawError(err.message)
    } finally {
      setDrawing(false)
    }
  }
  async function handleRemove() {
    setRemoveBusy(true)
    setRemoveError(null)
    try {
      await removeMember(group.id, removing.id)
      setRemoving(null)
    } catch {
      setRemoveError('Couldn’t remove them. Check your connection and try again.')
    } finally {
      setRemoveBusy(false)
    }
  }

  const visible = showAll ? members : members.slice(0, COLLAPSED_COUNT)
  const hidden = members.length - visible.length
  const inviteUrl = `${window.location.origin}/join/${group.code}`

  async function handleInvite() {
    const text = `Join "${group.name}" on Secret Santa with code ${formatCode(group.code)}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Secret Santa', text, url: inviteUrl })
        return
      }
      await navigator.clipboard.writeText(`${text}: ${inviteUrl}`)
      setInviteNote('Invite link copied')
    } catch (err) {
      if (err?.name === 'AbortError') return
      setInviteNote(`Share this code: ${formatCode(group.code)}`)
    }
    setTimeout(() => setInviteNote(null), 2500)
  }

  return (
    <main className="screen stub group">
      <Snow variant="top" />

      <div className="group__top">
        <BackButton />
        <div className="group__actions">
          {isOrganizer && (
            <Link to={`/group/${group.id}/edit`} className="chip-btn chip-btn--icon" aria-label="Edit group">
              <PencilIcon />
            </Link>
          )}
          {isOrganizer && !drawn && (
            <button type="button" className="chip-btn" onClick={handleInvite}>
              <ShareIcon />
              Invite
            </button>
          )}
        </div>
      </div>

      <div className="page-head page-head--tight">
        <h1 className="h-display group__title">{group.name}</h1>
        <span className="group__sub">
          {isOrganizer ? `Code ${formatCode(group.code)} · You’re the organizer` : `Organized by ${group.organizerName}`}
        </span>
        {inviteNote && (
          <span className="toast" role="status">
            {inviteNote}
          </span>
        )}
      </div>

      <div className="stat-row">
        <Stat tone="white" label="Budget" value={money(group.budget)} />
        <Stat tone="white" label="Draw on" value={group.drawDate ? shortDate(group.drawDate) : 'Anytime'} />
        <Stat tone="white" label="Exchange" value={group.exchangeDate ? shortDate(group.exchangeDate) : 'Not set'} />
      </div>

      <section className="members">
        <div className="members__head">
          <h2 className="members__title">Members</h2>
          <span className="members__count">{group.memberCount} joined</span>
        </div>
        <ul className="member-list">
          {visible.map((m) => (
            <li key={m.id} className="member">
              <div className="member__avatar" style={{ background: avatarColor(m.id) }} aria-hidden="true">
                {initials(m.name)}
              </div>
              <span className="member__name">
                {m.name}
                {m.id === user.uid ? ' (you)' : ''}
              </span>
              {isOrganizer && !drawn && m.id !== group.organizerId ? (
                <button
                  type="button"
                  className="member__remove"
                  aria-label={`Remove ${m.name}`}
                  onClick={() => {
                    setRemoveError(null)
                    setRemoving(m)
                  }}
                >
                  <XIcon size={16} />
                </button>
              ) : (
                <span className="member__status">{m.id === group.organizerId ? 'Organizer' : 'Joined'}</span>
              )}
            </li>
          ))}
          {hidden > 0 && (
            <li>
              <button type="button" className="member-more" onClick={() => setShowAll(true)}>
                + {hidden} more
              </button>
            </li>
          )}
        </ul>
      </section>

      <div style={{ flexGrow: 1 }} />

      <div className="group__footer">
        {drawn ? (
          <>
            <Link
              to={`/group/${group.id}/reveal`}
              className={revealed && mySeat != null ? 'primary-btn primary-btn--done' : 'primary-btn'}
            >
              {revealed && mySeat != null ? (
                <>
                  <CheckIcon color="#1F5136" />
                  Name already pulled
                </>
              ) : mySeat === null ? (
                <>
                  <ShuffleIcon />
                  Draw from the hat
                </>
              ) : (
                <>
                  See who you got
                  <ArrowRightIcon color="#FFFFFF" />
                </>
              )}
            </Link>
            <p className="group__note">
              {revealed && mySeat != null
                ? 'You’ve seen who you got. Tap to look again; only you can see your match.'
                : (group.drawnCount ?? 0) >= group.memberCount
                ? 'Names are drawn. Only you can see your match.'
                : `${group.drawnCount ?? 0} of ${group.memberCount} have drawn from the hat. Only you can see your match.`}
            </p>
          </>
        ) : isOrganizer ? (
          <>
            <button type="button" className="primary-btn" disabled={!canDraw} onClick={() => setConfirming(true)}>
              <ShuffleIcon />
              Draw names
            </button>
            <p className="group__note">
              {canDraw
                ? 'The app draws a person for everyone at once. Nobody gets themselves, and nobody sees anyone else’s match.'
                : `You need at least ${MIN_MEMBERS} people to draw names. Tap Invite to share the code.`}
            </p>
          </>
        ) : (
          <p className="group__note">
            Waiting for {firstName(group.organizerName)} to draw names. Then you can unwrap your person, and only you
            will see who it is.
          </p>
        )}
      </div>

      {confirming && (
        <div className="sheet-backdrop" onClick={() => !drawing && setConfirming(false)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="draw-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="draw-title" className="sheet__title">
              Draw names for {group.memberCount} people?
            </h2>
            <p className="sheet__text">
              The app draws a person for everyone at once. Nobody gets themselves, and the app never shows anyone
              else’s match, including you. After this, no one else can join and it can’t be undone.
            </p>
            {drawError && (
              <p className="signin__error" role="alert">
                {drawError}
              </p>
            )}
            <button type="button" className="primary-btn" onClick={handleDraw} disabled={drawing}>
              <ShuffleIcon />
              {drawing ? 'Drawing names…' : 'Draw names'}
            </button>
            <button type="button" className="sheet__cancel" onClick={() => setConfirming(false)} disabled={drawing}>
              Not yet
            </button>
          </div>
        </div>
      )}

      {removing && (
        <div className="sheet-backdrop" onClick={() => !removeBusy && setRemoving(null)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="remove-title" className="sheet__title">
              Remove {firstName(removing.name)}?
            </h2>
            <p className="sheet__text">
              They’ll be taken out of {group.name}. They can join again if they still have the code.
            </p>
            {removeError && (
              <p className="signin__error" role="alert">
                {removeError}
              </p>
            )}
            <button type="button" className="primary-btn" onClick={handleRemove} disabled={removeBusy}>
              {removeBusy ? 'Removing…' : 'Remove'}
            </button>
            <button type="button" className="sheet__cancel" onClick={() => setRemoving(null)} disabled={removeBusy}>
              Keep them
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

function Shell({ children }) {
  return (
    <main className="screen stub">
      <Snow variant="top" />
      <BackButton />
      {children}
    </main>
  )
}
