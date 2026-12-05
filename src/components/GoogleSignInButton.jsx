import { useEffect, useRef, useState } from 'react'
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth'
import { useAuth } from '../auth'
import { auth, googleClientId, usingEmulators } from '../firebase'
import { GoogleGIcon } from './Icons'

const GSI_SRC = 'https://accounts.google.com/gsi/client'
let gsiPromise

function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve()
  gsiPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = GSI_SRC
    s.async = true
    s.onload = resolve
    s.onerror = () => {
      gsiPromise = undefined
      reject(new Error('Could not load Google sign-in'))
    }
    document.head.appendChild(s)
  })
  return gsiPromise
}

function friendlyError(err) {
  switch (err?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again.'
    case 'auth/unauthorized-domain':
      return 'This domain isn’t authorized in Firebase yet (Authentication → Settings → Authorized domains).'
    case 'auth/operation-not-allowed':
      return 'Google sign-in isn’t enabled in Firebase yet (Authentication → Sign-in method).'
    default:
      return 'Sign-in didn’t work. Please try again.'
  }
}

/**
 * Google's official "Continue with Google" button (Google Identity Services).
 * The ID token it returns is exchanged for a Firebase session.
 * Without a Google client ID it falls back to a brand-compliant button that
 * uses Firebase's own Google popup.
 */
export default function GoogleSignInButton() {
  const { signInWithGooglePopup } = useAuth()
  const slotRef = useRef(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [gsiFailed, setGsiFailed] = useState(false)
  // The emulator can't verify real Google tokens, so it uses Firebase's popup.
  const useOfficial = Boolean(googleClientId) && !usingEmulators && !gsiFailed

  useEffect(() => {
    if (!useOfficial) return
    let cancelled = false
    loadGsi()
      .then(() => {
        if (cancelled || !slotRef.current) return
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          use_fedcm_for_button: true,
          callback: async ({ credential }) => {
            setError(null)
            setBusy(true)
            try {
              await signInWithCredential(auth, GoogleAuthProvider.credential(credential))
            } catch (err) {
              setError(friendlyError(err))
            } finally {
              setBusy(false)
            }
          },
        })
        const width = Math.min(400, Math.max(200, Math.round(slotRef.current.offsetWidth)))
        window.google.accounts.id.renderButton(slotRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'center',
          width,
        })
      })
      .catch(() => !cancelled && setGsiFailed(true))
    return () => {
      cancelled = true
    }
  }, [useOfficial])

  async function handleFallback() {
    setError(null)
    setBusy(true)
    try {
      await signInWithGooglePopup()
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {useOfficial ? (
        <div ref={slotRef} className="gsi-slot" aria-busy={busy} />
      ) : (
        <button type="button" className="google-btn" onClick={handleFallback} disabled={busy}>
          <GoogleGIcon size={22} />
          Continue with Google
        </button>
      )}
      {error && (
        <p className="signin__error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
