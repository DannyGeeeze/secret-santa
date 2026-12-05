import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firebase'
import { getMyWishes } from './wishlist'

// Join codes: 6 characters, shown as "K7Q-2MX". No 0/O, 1/I/L, so they're
// easy to read aloud and type.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 6

export function normalizeCode(input) {
  return (input || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH)
}

export function formatCode(code) {
  const c = normalizeCode(code)
  return c.length > 3 ? `${c.slice(0, 3)}-${c.slice(3)}` : c
}

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

function memberDoc(user) {
  return {
    name: user.displayName || user.email || 'Someone',
    photoURL: user.photoURL || null,
    joinedAt: serverTimestamp(),
  }
}

export class GroupError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

/** Creates a group with a fresh unique code; the creator is organizer and first member. */
export async function createGroup(user, { name, budget, drawDate, exchangeDate }) {
  const wishes = await getMyWishes(user.uid)
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode()
    const groupRef = doc(collection(db, 'groups'))
    const codeRef = doc(db, 'codes', code)
    try {
      await runTransaction(db, async (tx) => {
        const existing = await tx.get(codeRef)
        if (existing.exists()) throw new GroupError('code-taken', 'Code already in use')
        tx.set(groupRef, {
          name: name.trim(),
          code,
          budget,
          // Dates are optional; leave them out when not set.
          ...(drawDate ? { drawDate } : {}),
          ...(exchangeDate ? { exchangeDate } : {}),
          organizerId: user.uid,
          organizerName: user.displayName || user.email || 'Organizer',
          status: 'open',
          memberIds: [user.uid],
          memberCount: 1,
          createdAt: serverTimestamp(),
        })
        tx.set(codeRef, { groupId: groupRef.id })
        tx.set(doc(groupRef, 'members', user.uid), memberDoc(user))
        tx.set(doc(groupRef, 'wishlists', user.uid), { wishes })
      })
      return groupRef.id
    } catch (err) {
      if (err instanceof GroupError && err.code === 'code-taken') continue
      throw err
    }
  }
  throw new GroupError('no-code', 'Could not create a unique code. Please try again.')
}

/** Organizer only: change the name, budget and dates. Empty dates are cleared. */
export async function updateGroupDetails(groupId, { name, budget, drawDate, exchangeDate }) {
  await updateDoc(doc(db, 'groups', groupId), {
    name: name.trim(),
    budget,
    drawDate: drawDate || deleteField(),
    exchangeDate: exchangeDate || deleteField(),
  })
}

/**
 * Organizer only: delete the group and everything in it, in one batch (no
 * server needed). The organizer knows every member, so every seat, position
 * and wish list can be named without reading them.
 */
export async function deleteGroup(group) {
  const groupRef = doc(db, 'groups', group.id)
  const b = writeBatch(db)
  for (let n = 0; n < group.memberCount; n++) b.delete(doc(groupRef, 'positions', String(n)))
  for (const uid of group.memberIds) {
    b.delete(doc(groupRef, 'seats', uid))
    b.delete(doc(groupRef, 'wishlists', uid))
    b.delete(doc(groupRef, 'members', uid))
  }
  b.delete(doc(db, 'codes', group.code))
  b.delete(groupRef)
  await b.commit()
}

/** Looks up a group by join code. Returns { id, ...data } or null. */
export async function findGroupByCode(code) {
  const c = normalizeCode(code)
  if (c.length !== CODE_LENGTH) return null
  const codeSnap = await getDoc(doc(db, 'codes', c))
  if (!codeSnap.exists()) return null
  const groupSnap = await getDoc(doc(db, 'groups', codeSnap.data().groupId))
  return groupSnap.exists() ? { id: groupSnap.id, ...groupSnap.data() } : null
}

/** Adds the signed-in user to a group. Safe to call if already a member. */
export async function joinGroup(user, groupId) {
  const groupRef = doc(db, 'groups', groupId)
  const wishes = await getMyWishes(user.uid)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(groupRef)
    if (!snap.exists()) throw new GroupError('not-found', 'That group no longer exists.')
    const g = snap.data()
    if (g.memberIds.includes(user.uid)) return
    if (g.status !== 'open') throw new GroupError('closed', 'Names have already been drawn for this group.')
    tx.update(groupRef, { memberIds: arrayUnion(user.uid), memberCount: increment(1) })
    tx.set(doc(groupRef, 'members', user.uid), memberDoc(user))
    tx.set(doc(groupRef, 'wishlists', user.uid), { wishes })
  })
  return groupId
}

/** Live list of the user's groups, soonest exchange first. */
export function watchMyGroups(uid, onChange, onError) {
  const q = query(collection(db, 'groups'), where('memberIds', 'array-contains', uid))
  return onSnapshot(
    q,
    (snap) => {
      const groups = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      groups.sort((a, b) => (a.exchangeDate || '9999').localeCompare(b.exchangeDate || '9999')) // undated last
      onChange(groups)
    },
    onError,
  )
}

/** Live group doc. `fromCache` is true until the server has confirmed it. */
export function watchGroup(groupId, onChange, onError) {
  const ref = doc(db, 'groups', groupId)
  let confirmed = false
  // Some phones (e.g. Safari opened from Messages) can leave the live listener
  // stuck on an old cached copy, which showed a blank page right after
  // joining. If the server hasn't answered quickly, ask it directly.
  const fallback = setTimeout(async () => {
    if (confirmed) return
    try {
      const snap = await runTransaction(db, (tx) => tx.get(ref))
      if (confirmed) return
      confirmed = true
      onChange(snap.exists() ? { id: snap.id, ...snap.data(), fromCache: false } : null)
    } catch {
      // The listener will still deliver (or report) the result.
    }
  }, 1500)
  const stop = onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.metadata.fromCache) confirmed = true
      else if (confirmed) return // don't go back to an older copy
      onChange(snap.exists() ? { id: snap.id, ...snap.data(), fromCache: snap.metadata.fromCache } : null)
    },
    onError,
  )
  return () => {
    clearTimeout(fallback)
    stop()
  }
}

export function watchMembers(groupId, onChange, onError) {
  return onSnapshot(
    collection(db, 'groups', groupId, 'members'),
    (snap) => {
      const members = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      members.sort((a, b) => (a.joinedAt?.toMillis?.() ?? Infinity) - (b.joinedAt?.toMillis?.() ?? Infinity))
      onChange(members)
    },
    onError,
  )
}

// ---------- The hat ----------
// Everyone sits in a random hidden circle and gives to the person in the next
// seat. Security rules let you read only your own seat and the next one.
// (Groups opened by older versions of the app have each person take their
// own seat with drawFromHat; that still works.)

export const MIN_MEMBERS = 3

/** Organizer only: opens the hat. Nobody can join after this. */
/**
 * Organizer: opens the hat and seats everyone in a random circle at once, so
 * every present opens on the first tap. The app never shows the list; rules
 * then let each person read only their own seat and the next one.
 */
export async function openHat(groupId) {
  const groupRef = doc(db, 'groups', groupId)
  let members
  try {
    const [g, snap] = await Promise.all([getDoc(groupRef), getDocs(collection(groupRef, 'members'))])
    members = snap.docs.map((d) => ({ uid: d.id, name: d.data().name || 'Someone' }))
    if (members.length !== g.data().memberCount) throw new Error('members changed')
  } catch {
    throw new GroupError('draw-failed', 'Couldn’t start the draw. Check your connection and try again.')
  }
  const seats = shuffledSeats(members.length)
  const b = writeBatch(db)
  members.forEach((m, i) => {
    b.set(doc(groupRef, 'positions', String(seats[i])), { uid: m.uid, name: m.name })
    b.set(doc(groupRef, 'seats', m.uid), { position: seats[i] })
  })
  b.update(groupRef, { status: 'drawn', drawnCount: members.length, drawnAt: serverTimestamp() })
  try {
    await b.commit()
  } catch {
    // Most likely someone joined at the same moment; trying again picks them up.
    throw new GroupError('draw-failed', 'Couldn’t draw names. Please try again.')
  }
}

/** Organizer: take someone out of the group before the hat opens. */
export async function removeMember(groupId, uid) {
  const groupRef = doc(db, 'groups', groupId)
  const b = writeBatch(db)
  b.update(groupRef, { memberIds: arrayRemove(uid), memberCount: increment(-1) })
  b.delete(doc(groupRef, 'members', uid))
  b.delete(doc(groupRef, 'wishlists', uid))
  await b.commit()
}

function shuffledSeats(n) {
  const seats = Array.from({ length: n }, (_, i) => i)
  const rand = crypto.getRandomValues(new Uint32Array(n))
  for (let i = n - 1; i > 0; i--) {
    const j = rand[i] % (i + 1)
    ;[seats[i], seats[j]] = [seats[j], seats[i]]
  }
  return seats
}

/**
 * Takes a random free seat for you. Seats are tried in random order; a taken
 * seat is refused by the rules, so we just move on to the next one.
 * Returns your seat number.
 */
export async function drawFromHat(groupId, user, memberCount) {
  const existing = await getDoc(doc(db, 'groups', groupId, 'seats', user.uid))
  if (existing.exists()) return existing.data().position

  for (const position of shuffledSeats(memberCount)) {
    const batch = writeBatch(db)
    batch.set(doc(db, 'groups', groupId, 'positions', String(position)), {
      uid: user.uid,
      name: user.displayName || user.email || 'Someone',
    })
    batch.set(doc(db, 'groups', groupId, 'seats', user.uid), { position })
    batch.update(doc(db, 'groups', groupId), { drawnCount: increment(1) })
    try {
      await batch.commit()
      return position
    } catch (err) {
      if (err?.code !== 'permission-denied') {
        throw new GroupError('draw-failed', 'Couldn’t draw from the hat. Check your connection and try again.')
      }
      // Seat taken (or we just drew on another device): try the next one.
      const again = await getDoc(doc(db, 'groups', groupId, 'seats', user.uid))
      if (again.exists()) return again.data().position
    }
  }
  throw new GroupError('draw-failed', 'Couldn’t find a free seat in the hat. Please try again.')
}

/**
 * Your seat number, live (null until you've drawn). Only reports seats the
 * server has confirmed: the rules for reading the next seat check your saved
 * seat, so asking any earlier would be refused.
 */
export function watchMySeat(groupId, uid, onChange, onError) {
  return onSnapshot(
    doc(db, 'groups', groupId, 'seats', uid),
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.metadata.hasPendingWrites) return
      onChange(snap.exists() ? snap.data().position : null)
    },
    onError,
  )
}

/** The person you give to, read once ({ uid, name } or null). */
export async function getMyPerson(groupId, mySeat, memberCount) {
  const snap = await getDoc(doc(db, 'groups', groupId, 'positions', String((mySeat + 1) % memberCount)))
  return snap.exists() ? snap.data() : null
}

/**
 * The person you give to: whoever takes the seat after yours. Calls onChange
 * with { uid, name }, or null while that seat is still empty.
 */
export function watchMyPerson(groupId, mySeat, memberCount, onChange, onError) {
  const next = (mySeat + 1) % memberCount
  const ref = doc(db, 'groups', groupId, 'positions', String(next))
  let stop = () => {}
  let tries = 0
  let timer = null
  // Right after drawing, the server can briefly refuse while your seat is
  // still being saved, so retry a few times before giving up.
  const listen = () => {
    stop = onSnapshot(
      ref,
      (snap) => {
        tries = 0
        onChange(snap.exists() ? snap.data() : null)
      },
      (err) => {
        if (err?.code === 'permission-denied' && tries < 4) {
          tries++
          timer = setTimeout(listen, 500 * tries)
        } else {
          onError(err)
        }
      },
    )
  }
  listen()
  return () => {
    clearTimeout(timer)
    stop()
  }
}
