import { collection, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, where, writeBatch } from 'firebase/firestore'
import { db } from '../firebase'

// A wish list is a short list of plain-text ideas.
//   users/{uid}.wishes                    your own copy (only you can read it)
//   groups/{g}/wishlists/{uid}.wishes     a copy in every group you're in;
//                                         only whoever drew you in that group
//                                         can read it (see firestore.rules).
// Keep these limits in step with firestore.rules.
export const MAX_WISHES = 10
export const MAX_WISH_LENGTH = 100

export function cleanWish(text) {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_WISH_LENGTH)
}

/** Your wish list, live. Calls onChange with an array of strings. */
export function watchMyWishList(uid, onChange, onError) {
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => onChange(snap.data()?.wishes ?? []),
    onError,
  )
}

/** Your current wish list once, e.g. to copy into a group you're joining. */
export async function getMyWishes(uid) {
  try {
    const snap = await getDoc(doc(db, 'users', uid))
    return snap.data()?.wishes ?? []
  } catch {
    return []
  }
}

/** Saves your list and copies it into every group you belong to, in one write. */
export async function saveWishList(uid, wishes) {
  const groups = await getDocs(query(collection(db, 'groups'), where('memberIds', 'array-contains', uid)))
  const batch = writeBatch(db)
  batch.set(doc(db, 'users', uid), { wishes, updatedAt: serverTimestamp() })
  for (const g of groups.docs) batch.set(doc(db, 'groups', g.id, 'wishlists', uid), { wishes })
  await batch.commit()
}

/** The wish list of the person you drew in a group, live. */
export function watchReceiverWishes(groupId, uid, onChange, onError) {
  return onSnapshot(
    doc(db, 'groups', groupId, 'wishlists', uid),
    (snap) => onChange(snap.data()?.wishes ?? []),
    onError,
  )
}
