import { GoogleAuthProvider, signInWithCredential, updateProfile } from 'firebase/auth'
import { auth } from '../firebase'

// Only shown with `npm run dev:emulators`. The Auth emulator accepts unsigned
// fake Google tokens, so these sign in as made-up test people instantly.
const TEST_PEOPLE = [
  { sub: 'test-sam', name: 'Sam Rivera', email: 'sam@example.com' },
  { sub: 'test-jordan', name: 'Jordan Lee', email: 'jordan@example.com' },
  { sub: 'test-priya', name: 'Priya Mehta', email: 'priya@example.com' },
  { sub: 'test-theo', name: 'Theo Okafor', email: 'theo@example.com' },
]

async function signInAs(p) {
  const token = JSON.stringify({ sub: p.sub, email: p.email, email_verified: true, name: p.name })
  const { user } = await signInWithCredential(auth, GoogleAuthProvider.credential(token))
  if (user.displayName !== p.name) await updateProfile(user, { displayName: p.name })
}

export default function EmulatorSignIn() {
  return (
    <div className="emu">
      <span className="emu__label">Emulator test accounts</span>
      <div className="emu__row">
        {TEST_PEOPLE.map((p) => (
          <button key={p.sub} type="button" className="emu__btn" onClick={() => signInAs(p)}>
            {p.name.split(' ')[0]}
          </button>
        ))}
      </div>
    </div>
  )
}
