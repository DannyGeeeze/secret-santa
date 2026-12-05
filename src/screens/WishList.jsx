import { useEffect, useRef, useState } from 'react'
import Snow from '../components/Snow'
import TabBar from '../components/TabBar'
import { ScreenMessage } from '../components/Bits'
import { PlusIcon, XIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { MAX_WISHES, MAX_WISH_LENGTH, cleanWish, saveWishList, watchMyWishList } from '../lib/wishlist'

// My wish list — not in the design files; built in the same style as Home,
// with the same wish rows the Reveal card shows.
export default function WishList() {
  const { user } = useAuth()
  const [saved, setSaved] = useState(undefined) // undefined = loading
  const [draft, setDraft] = useState(null) // list shown while a save is in flight
  const [text, setText] = useState('')
  const [status, setStatus] = useState(null) // 'saving' | 'saved' | 'error'
  const [loadError, setLoadError] = useState(false)
  const chain = useRef(Promise.resolve())
  const latest = useRef(0)
  const inputRef = useRef(null)

  useEffect(
    () =>
      watchMyWishList(
        user.uid,
        (w) => {
          setSaved(w)
          setLoadError(false)
        },
        () => setLoadError(true),
      ),
    [user.uid],
  )

  const wishes = draft ?? saved ?? []
  const full = wishes.length >= MAX_WISHES
  const cleaned = cleanWish(text)
  const duplicate = wishes.some((w) => w.toLowerCase() === cleaned.toLowerCase())

  // Saves run one after another; only the newest one clears the draft.
  function save(next) {
    const n = ++latest.current
    setDraft(next)
    setStatus('saving')
    chain.current = chain.current
      .then(() => saveWishList(user.uid, next))
      .then(
        () => {
          if (n !== latest.current) return
          setDraft(null)
          setStatus('saved')
        },
        () => {
          if (n !== latest.current) return
          setDraft(null)
          setStatus('error')
        },
      )
  }

  function handleAdd(e) {
    e.preventDefault()
    if (!cleaned || full || duplicate) return
    save([...wishes, cleaned])
    setText('')
    inputRef.current?.focus()
  }

  function handleRemove(index) {
    save(wishes.filter((_, i) => i !== index))
  }

  return (
    <div className="screen home">
      <Snow variant="top" />

      <main className="home__body wishlist">
        <header className="home__greeting">
          <span className="home__hello">Your Secret Santa sees this</span>
          <h1 className="h-display home__title">My wish list</h1>
        </header>

        {loadError && (
          <ScreenMessage title="Couldn’t load your wish list">Check your connection and try again.</ScreenMessage>
        )}

        {saved !== undefined && (
          <section className="card wish-card" aria-labelledby="wish-heading">
            <div className="wish-card__head">
              <h2 id="wish-heading" className="wish-card__title">
                Gift ideas
              </h2>
              <span className="wish-card__count">
                {wishes.length} of {MAX_WISHES}
              </span>
            </div>

            {wishes.length === 0 ? (
              <p className="card__text">
                Add a few ideas: sizes, favorite colors, a book you’ve been meaning to read, or a treat you’d never buy
                yourself.
              </p>
            ) : (
              <ul className="wish-list">
                {wishes.map((w, i) => (
                  <li key={`${i}-${w}`} className="wish wish--editable">
                    <span className="wish__dot" aria-hidden="true" />
                    <span className="wish__text">{w}</span>
                    <button
                      type="button"
                      className="wish__remove"
                      onClick={() => handleRemove(i)}
                      aria-label={`Remove ${w}`}
                    >
                      <XIcon />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form className="wish-add" onSubmit={handleAdd}>
              <label htmlFor="wish-input" className="visually-hidden">
                Add a gift idea
              </label>
              <input
                id="wish-input"
                ref={inputRef}
                className="text-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={full ? 'Your list is full' : 'Add an idea'}
                maxLength={MAX_WISH_LENGTH}
                disabled={full}
                autoComplete="off"
                enterKeyHint="done"
              />
              <button
                type="submit"
                className="wish-add__btn"
                disabled={!cleaned || full || duplicate}
                aria-label="Add idea"
              >
                <PlusIcon color="#FFFFFF" />
              </button>
            </form>

            {duplicate && cleaned && <p className="wish-card__note">That one’s already on your list.</p>}
            {full && <p className="wish-card__note">That’s {MAX_WISHES} ideas. Remove one to add another.</p>}
          </section>
        )}

        <p className="wishlist__status" role="status">
          {status === 'saving' && 'Saving…'}
          {status === 'saved' && 'Saved to all your groups.'}
          {status === 'error' && 'Couldn’t save. Check your connection and try again.'}
          {!status && 'In each group, only the person who draws your name can see this list.'}
        </p>
      </main>

      <TabBar />
    </div>
  )
}
