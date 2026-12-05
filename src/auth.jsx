import { createContext, useContext, useEffect, useState } from 'react'
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from './firebase'

const AuthContext = createContext(null)

// Dev-only stand-in user so the Home screen can be previewed before the
// Firebase config is filled in. Never available in a production build.
const PREVIEW_KEY = 'ss-preview-user'
const previewUser = { uid: 'preview', displayName: 'Alex Kim', email: 'preview@example.com', isPreview: true }
const canPreview = import.meta.env.DEV && !isFirebaseConfigured

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    canPreview && sessionStorage.getItem(PREVIEW_KEY) ? previewUser : null,
  )
  const [loading, setLoading] = useState(isFirebaseConfigured)

  useEffect(() => {
    if (!auth) return
    // Finishes a sign-in that fell back to a full-page redirect (popup blocked).
    getRedirectResult(auth).catch((err) => console.warn('Google sign-in redirect failed', err?.code))
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
  }, [])

  const value = {
    user,
    loading,
    canPreview,

    // Fallback when no Google client ID is set: Firebase's own Google flow.
    signInWithGooglePopup: async () => {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      try {
        await signInWithPopup(auth, provider)
      } catch (err) {
        if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider)
        } else {
          throw err
        }
      }
    },

    startPreview: () => {
      if (!canPreview) return
      sessionStorage.setItem(PREVIEW_KEY, '1')
      setUser(previewUser)
    },

    signOut: async () => {
      if (user?.isPreview) {
        sessionStorage.removeItem(PREVIEW_KEY)
        setUser(null)
        return
      }
      window.google?.accounts?.id?.disableAutoSelect()
      await firebaseSignOut(auth)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
