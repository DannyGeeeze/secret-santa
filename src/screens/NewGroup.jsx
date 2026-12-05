import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import Snow from '../components/Snow'
import { BackButton, ScreenMessage } from '../components/Bits'
import { TrashIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { createGroup, deleteGroup, updateGroupDetails, watchGroup } from '../lib/groups'

function todayISO() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

// Create group — not in the design files; built in the same style as Join.
export default function NewGroup() {
  const { user } = useAuth()
  const navigate = useNavigate()
  return (
    <GroupForm
      title="New group"
      sub="You’ll be the organizer. Share the code so everyone can join, then draw names."
      submitLabel="Create group"
      savingLabel="Creating…"
      failMessage="Couldn’t create the group. Check your connection and try again."
      onSave={async (fields) => {
        const id = await createGroup(user, fields)
        navigate(`/group/${id}`, { replace: true })
      }}
    />
  )
}

// Edit group: the organizer changes the details, or deletes the group.
export function EditGroup() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [group, setGroup] = useState(undefined)
  const [error, setError] = useState(false)
  const [deleting, setDeleting] = useState(false) // false | 'confirm' | 'working'
  const [deleteError, setDeleteError] = useState(null)

  // Read the group once for the form; don't overwrite what's being typed.
  useEffect(() => {
    let done = false
    return watchGroup(
      id,
      (g) => {
        if (done || (g && g.fromCache)) return
        done = true
        setGroup(g)
      },
      () => setError(true),
    )
  }, [id])

  if (error || group === null)
    return (
      <main className="screen stub">
        <Snow variant="top" />
        <BackButton />
        <ScreenMessage title={error ? 'Couldn’t load this group' : 'Group not found'}>
          {error ? 'Check your connection and try again.' : 'It may have been removed.'}
        </ScreenMessage>
      </main>
    )
  if (group === undefined)
    return (
      <main className="screen stub">
        <Snow variant="top" />
      </main>
    )
  if (group.organizerId !== user.uid) return <Navigate to={`/group/${id}`} replace />

  async function handleDelete() {
    setDeleting('working')
    setDeleteError(null)
    try {
      await deleteGroup(group)
      navigate('/', { replace: true })
    } catch {
      setDeleteError('Couldn’t delete the group. Check your connection and try again.')
      setDeleting('confirm')
    }
  }

  return (
    <>
      <GroupForm
        title="Edit group"
        sub="Only you, the organizer, can change these."
        initial={group}
        submitLabel="Save changes"
        savingLabel="Saving…"
        failMessage="Couldn’t save. Check your connection and try again."
        onSave={async (fields) => {
          await updateGroupDetails(id, fields)
          navigate(`/group/${id}`, { replace: true })
        }}
        extra={
          <button type="button" className="danger-btn" onClick={() => setDeleting('confirm')}>
            <TrashIcon />
            Delete group
          </button>
        }
      />

      {deleting && (
        <div className="sheet-backdrop" onClick={() => deleting !== 'working' && setDeleting(false)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-title" className="sheet__title">
              Delete “{group.name}”?
            </h2>
            <p className="sheet__text">
              This removes the group{group.memberCount > 1 ? ` for all ${group.memberCount} people` : ''}, including{' '}
              {group.status === 'drawn' ? 'who drew whom and ' : ''}the wish lists shared with it. It can’t be undone.
            </p>
            {deleteError && (
              <p className="signin__error" role="alert">
                {deleteError}
              </p>
            )}
            <button type="button" className="primary-btn" onClick={handleDelete} disabled={deleting === 'working'}>
              {deleting === 'working' ? 'Deleting…' : 'Delete group'}
            </button>
            <button
              type="button"
              className="sheet__cancel"
              onClick={() => setDeleting(false)}
              disabled={deleting === 'working'}
            >
              Keep it
            </button>
          </div>
        </div>
      )}
    </>
  )
}

function GroupForm({ title, sub, initial, submitLabel, savingLabel, failMessage, onSave, extra }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [budget, setBudget] = useState(initial ? String(initial.budget) : '')
  const [drawDate, setDrawDate] = useState(initial?.drawDate ?? '')
  const [exchangeDate, setExchangeDate] = useState(initial?.exchangeDate ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const budgetNum = Number(budget)
  const problems = []
  if (budget !== '' && (!Number.isInteger(budgetNum) || budgetNum < 0)) problems.push('Budget should be a whole dollar amount.')
  if (drawDate && exchangeDate && exchangeDate < drawDate) problems.push('The exchange should be on or after the draw.')
  const ready = name.trim() && budget !== '' && problems.length === 0 // dates are optional
  // New groups start from today; an existing group may already have a past date.
  const minDate = initial ? undefined : todayISO()

  async function handleSubmit(e) {
    e.preventDefault()
    if (!ready || saving) return
    setSaving(true)
    setError(null)
    try {
      await onSave({ name, budget: budgetNum, drawDate, exchangeDate })
    } catch {
      setError(failMessage)
      setSaving(false)
    }
  }

  return (
    <main className="screen stub">
      <Snow variant="top" />
      <BackButton />

      <div className="page-head">
        <h1 className="h-display page-title">{title}</h1>
        <p className="page-sub">{sub}</p>
      </div>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="g-name" className="field__label">
            Group name
          </label>
          <input
            id="g-name"
            className="text-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Family Holiday"
            maxLength={60}
            autoComplete="off"
            enterKeyHint="next"
          />
        </div>

        <div className="field">
          <label htmlFor="g-budget" className="field__label">
            Spending limit
          </label>
          <div className="money-input">
            <span aria-hidden="true">$</span>
            <input
              id="g-budget"
              className="text-input"
              value={budget}
              onChange={(e) => setBudget(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="50"
              inputMode="numeric"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="g-draw" className="field__label">
              Draw names <span className="field__optional">optional</span>
            </label>
            <input
              id="g-draw"
              type="date"
              className="text-input"
              value={drawDate}
              min={minDate}
              onChange={(e) => setDrawDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="g-exchange" className="field__label">
              Exchange gifts <span className="field__optional">optional</span>
            </label>
            <input
              id="g-exchange"
              type="date"
              className="text-input"
              value={exchangeDate}
              min={drawDate || minDate}
              onChange={(e) => setExchangeDate(e.target.value)}
            />
          </div>
        </div>

        {problems.map((p) => (
          <p key={p} className="form-hint" role="alert">
            {p}
          </p>
        ))}
        {error && (
          <p className="signin__error" role="alert">
            {error}
          </p>
        )}

        <div style={{ flexGrow: 1 }} />

        <button type="submit" className="primary-btn" disabled={!ready || saving}>
          {saving ? savingLabel : submitLabel}
        </button>
        {extra}
      </form>
    </main>
  )
}
