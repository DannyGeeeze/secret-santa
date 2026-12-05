import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import SignIn from './screens/SignIn'
import Home from './screens/Home'
import Profile from './screens/Profile'
import Legal from './screens/Legal'
import Join from './screens/Join'
import NewGroup, { EditGroup } from './screens/NewGroup'
import Group from './screens/Group'
import Reveal from './screens/Reveal'
import WishList from './screens/WishList'
import Snow from './components/Snow'

// While Firebase restores the session, show just the background so signed-in
// users never see a flash of the Sign in screen.
function Splash() {
  return (
    <div className="screen" aria-busy="true">
      <Snow variant="top" />
    </div>
  )
}

// A signed-out visitor who opened an invite link (/join/K7Q2MX) goes back to
// it after signing in. Other pages (e.g. Profile after signing out) don't.
const RETURN_KEY = 'ss-return-to'

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const signedOut = !loading && !user

  useEffect(() => {
    if (signedOut && location.pathname.startsWith('/join/')) sessionStorage.setItem(RETURN_KEY, location.pathname)
    if (user) sessionStorage.removeItem(RETURN_KEY) // arrived; forget it
  }, [signedOut, user, location.pathname])

  if (loading) return <Splash />
  if (!user) return <Navigate to="/signin" replace />
  return children
}

function SignedOutOnly({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  if (user) {
    return <Navigate to={sessionStorage.getItem(RETURN_KEY) || '/'} replace />
  }
  return children
}

export default function App() {
  const { pathname } = useLocation()
  // #root is the scroller now, so start each screen at the top.
  useEffect(() => {
    document.getElementById('root')?.scrollTo(0, 0)
  }, [pathname])

  return (
    <Routes>
      <Route path="/signin" element={<SignedOutOnly><SignIn /></SignedOutOnly>} />
      <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
      <Route path="/join" element={<RequireAuth><Join /></RequireAuth>} />
      <Route path="/join/:code" element={<RequireAuth><Join /></RequireAuth>} />
      <Route path="/new" element={<RequireAuth><NewGroup /></RequireAuth>} />
      <Route path="/group/:id" element={<RequireAuth><Group /></RequireAuth>} />
      <Route path="/group/:id/edit" element={<RequireAuth><EditGroup /></RequireAuth>} />
      <Route path="/group/:id/reveal" element={<RequireAuth><Reveal /></RequireAuth>} />
      <Route path="/wishlist" element={<RequireAuth><WishList /></RequireAuth>} />
      <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
      <Route path="/privacy" element={<Legal kind="privacy" />} />
      <Route path="/terms" element={<Legal kind="terms" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
