import Snow from '../components/Snow'
import GoogleSignInButton from '../components/GoogleSignInButton'
import { GiftIcon } from '../components/Icons'
import { useAuth } from '../auth'
import { isFirebaseConfigured, usingEmulators } from '../firebase'
import EmulatorSignIn from '../components/EmulatorSignIn'

// Main.html — Sign in (first launch / signed out only)
export default function SignIn() {
  const { canPreview, startPreview } = useAuth()

  return (
    <main className="screen signin">
      <Snow variant="full" />

      <div className="brand">
        <div className="brand__mark">
          <GiftIcon size={24} />
        </div>
        <span className="brand__name">Secret Santa</span>
      </div>

      <div className="signin__hero">
        <h1 className="h-display signin__title">
          Draw names.
          <br />
          Keep the
          <br />
          <em>secret.</em>
        </h1>
      </div>

      <div className="signin__actions">
        {isFirebaseConfigured ? (
          <>
            <GoogleSignInButton />
            {usingEmulators && <EmulatorSignIn />}
          </>
        ) : (
          <>
            <p className="signin__note">
              Add your Firebase config to <code>.env</code> and restart <code>npm run dev</code> to turn on Google
              sign-in.
            </p>
            {canPreview && (
              <button type="button" className="text-btn" onClick={startPreview}>
                Preview Home with sample data
              </button>
            )}
          </>
        )}
      </div>
    </main>
  )
}
