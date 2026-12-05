import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Snow from '../components/Snow'
import { BackButton, Stat } from '../components/Bits'
import { CheckIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { CODE_LENGTH, GroupError, findGroupByCode, joinGroup, normalizeCode } from '../lib/groups'
import { money, shortDate } from '../lib/format'

// Join.html — Join a group with a 6-character code
export default function Join() {
  const { code: codeFromLink } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const inputRef = useRef(null)

  const [code, setCode] = useState(() => normalizeCode(codeFromLink))
  const [focused, setFocused] = useState(false)
  // Result of the last finished lookup, tagged with the code it was for.
  const [result, setResult] = useState(null) // { code, state: found|missing|error, group? }
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState(null)

  const complete = code.length === CODE_LENGTH

  useEffect(() => {
    if (!complete) return
    let cancelled = false
    findGroupByCode(code)
      .then((group) => !cancelled && setResult(group ? { code, state: 'found', group } : { code, state: 'missing' }))
      .catch(() => !cancelled && setResult({ code, state: 'error' }))
    return () => {
      cancelled = true
    }
  }, [code, complete])

  const lookup = !complete ? { state: 'idle' } : result?.code === code ? result : { state: 'loading' }

  const group = lookup.state === 'found' ? lookup.group : null
  const alreadyMember = group?.memberIds?.includes(user.uid)
  const closed = group && group.status !== 'open' && !alreadyMember

  async function handleJoin() {
    if (!group) return
    if (alreadyMember) return navigate(`/group/${group.id}`)
    setJoining(true)
    setJoinError(null)
    try {
      await joinGroup(user, group.id)
      navigate(`/group/${group.id}`, { replace: true, state: { joined: group.id } })
    } catch (err) {
      setJoinError(err instanceof GroupError ? err.message : 'Couldn’t join right now. Please try again.')
      setJoining(false)
    }
  }

  const activeIndex = Math.min(code.length, CODE_LENGTH - 1)

  return (
    <main className="screen stub join">
      <Snow variant="top" />
      <BackButton />

      <div className="page-head">
        <h1 className="h-display page-title">Join a group</h1>
        <p className="page-sub">Enter the 6-character code your organizer shared, or open their invite link.</p>
      </div>

      <div className="field">
        <label htmlFor="group-code" className="field__label">
          Group code
        </label>
        <div className="code-boxes" onClick={() => inputRef.current?.focus()}>
          <input
            ref={inputRef}
            id="group-code"
            className="code-input"
            value={code}
            onChange={(e) => {
              setCode(normalizeCode(e.target.value))
              setJoinError(null)
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoFocus={!codeFromLink}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            enterKeyHint="go"
            aria-describedby="code-status"
          />
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <FragmentBox key={i} index={i} char={code[i]} active={focused && i === activeIndex} />
          ))}
        </div>
      </div>

      <div id="code-status" aria-live="polite">
        {lookup.state === 'loading' && <p className="page-sub">Looking up that code…</p>}
        {lookup.state === 'missing' && (
          <div className="card card--notice">
            <span className="card__title">No group with that code</span>
            <span className="card__text">Check the code with your organizer and try again.</span>
          </div>
        )}
        {lookup.state === 'error' && (
          <div className="card card--notice">
            <span className="card__title">Couldn’t look that up</span>
            <span className="card__text">Check your connection and try again.</span>
          </div>
        )}
        {group && (
          <div className="card preview-card">
            <div className="preview-card__found">
              <CheckIcon />
              {alreadyMember ? 'You’re already in this group' : 'Group found'}
            </div>
            <div className="preview-card__info">
              <span className="preview-card__name">{group.name}</span>
              <span className="preview-card__by">Organized by {group.organizerName}</span>
            </div>
            <div className="stat-grid">
              <Stat label="Budget" value={money(group.budget)} />
              <Stat label="Exchange" value={group.exchangeDate ? shortDate(group.exchangeDate) : 'Not set'} />
              <Stat label="Members" value={group.memberCount} />
            </div>
            {closed && <span className="card__text">Names have already been drawn, so this group is closed.</span>}
          </div>
        )}
        {joinError && (
          <p className="signin__error" role="alert" style={{ marginTop: 12 }}>
            {joinError}
          </p>
        )}
      </div>

      <div style={{ flexGrow: 1 }} />

      <button type="button" className="primary-btn" onClick={handleJoin} disabled={!group || closed || joining}>
        {joining ? 'Joining…' : alreadyMember ? 'Open group' : 'Join group'}
      </button>
    </main>
  )
}

function FragmentBox({ index, char, active }) {
  return (
    <>
      {index === 3 && (
        <span aria-hidden="true" className="code-dash">
          –
        </span>
      )}
      <div aria-hidden="true" className={`code-box${active ? ' code-box--active' : ''}`}>
        {char || ''}
      </div>
    </>
  )
}
