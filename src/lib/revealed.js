import { collection, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firebase'

// Which groups you've already unwrapped your gift in, saved to your account
// (users/{uid}/revealed/{groupId}) so every device knows. Only you can see it.

export function markRevealed(uid, groupId) {
  return setDoc(doc(db, 'users', uid, 'revealed', groupId), { at: serverTimestamp() }).catch(() => {})
}

/** Live Set of group ids you've unwrapped. */
export function watchRevealed(uid, onChange) {
  return onSnapshot(
    collection(db, 'users', uid, 'revealed'),
    (snap) => onChange(new Set(snap.docs.map((d) => d.id))),
    () => onChange(new Set()),
  )
}
