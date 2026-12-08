import { useEffect, useState, createContext, useContext } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { supabase, isConfigured } from './lib/supabase'
import { getProfile } from './lib/data'
import { Shell } from './components/Shell'
import { Landing } from './pages/Landing'
import { Auth } from './pages/Auth'
import { Dashboard } from './pages/Dashboard'
import { Explore } from './pages/Explore'
import { NewReport } from './pages/NewReport'
import { ReportDetail } from './pages/ReportDetail'
import { MyReports } from './pages/MyReports'
import { Admin } from './pages/Admin'
import { Setup } from './pages/Setup'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)
function Guard({ children, admin = false }) {
  const { session, profile, loading } = useAuth()
  if (loading) return <div className="screen-loader"><div className="spinner"/><span>Loading CivicFix…</span></div>
  if (!session) return <Navigate to="/login" replace />
  if (admin && profile?.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}
function AppRoutes() {
  const { session } = useAuth()
  const location = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }) }, [location.pathname])
  if (!isConfigured) return <Setup />
  return <Routes>
    <Route path="/" element={session ? <Navigate to="/dashboard" replace /> : <Landing />} />
    <Route path="/login" element={session ? <Navigate to="/dashboard" replace /> : <Auth mode="login" />} />
    <Route path="/register" element={session ? <Navigate to="/dashboard" replace /> : <Auth mode="register" />} />
    <Route path="/dashboard" element={<Guard><Shell><Dashboard /></Shell></Guard>} />
    <Route path="/explore" element={<Guard><Shell><Explore /></Shell></Guard>} />
    <Route path="/report/new" element={<Guard><Shell><NewReport /></Shell></Guard>} />
    <Route path="/reports/:id" element={<Guard><Shell><ReportDetail /></Shell></Guard>} />
    <Route path="/my-reports" element={<Guard><Shell><MyReports /></Shell></Guard>} />
    <Route path="/admin" element={<Guard admin><Shell><Admin /></Shell></Guard>} />
    <Route path="*" element={<Navigate to={session ? '/dashboard' : '/'} replace />} />
  </Routes>
}
export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return
      setSession(data.session)
      if (data.session?.user) { try { setProfile(await getProfile(data.session.user.id)) } catch (e) { console.error(e) } }
      setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, next) => {
      setSession(next)
      if (next?.user) {
        setLoading(true)
        try { const p = await getProfile(next.user.id); setProfile(p) } catch (e) { console.error(e); setProfile(null) }
        setLoading(false)
      } else { setProfile(null); setLoading(false) }
    })
    return () => { alive = false; listener.subscription.unsubscribe() }
  }, [])
  return <AuthContext.Provider value={{ session, profile, loading, setProfile }}><AppRoutes /></AuthContext.Provider>
}
