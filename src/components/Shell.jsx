import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../App'
import { LayoutDashboard, Map, Plus, ClipboardList, ShieldCheck, Menu, X, LogOut, Bell, ChevronDown, MapPin } from 'lucide-react'

export function Shell({ children }) {
  const { session, profile } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const links = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/explore', label: 'Explore issues', icon: Map },
    { to: '/report/new', label: 'Report an issue', icon: Plus, accent: true },
    { to: '/my-reports', label: 'My reports', icon: ClipboardList },
    ...(profile?.role === 'admin' ? [{ to: '/admin', label: 'Admin console', icon: ShieldCheck }] : [])
  ]
  async function logout() { await supabase.auth.signOut(); navigate('/') }
  return <div className="app-shell">
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><MapPin size={21}/></div><div><b>Civic<span>Fix</span></b><small>YOUR CITY. YOUR VOICE.</small></div><button className="icon-btn mobile-close" onClick={() => setOpen(false)}><X/></button></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{links.map(({to,label,icon:Icon,accent}) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({isActive}) => `nav-link ${isActive?'active':''} ${accent?'nav-accent':''}`}><Icon size={18}/><span>{label}</span>{accent && <span className="nav-plus">+</span>}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon">✦</div><b>Small actions. Better streets.</b><p>Every verified report brings your neighbourhood one step forward.</p></div><div className="sidebar-credit">A civic platform by <b>Swapno Labs</b></div></div>
    </aside>
    {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close menu"/>}
    <main className="main-area"><header className="topbar"><div className="top-left"><button className="icon-btn menu-toggle" onClick={() => setOpen(true)}><Menu/></button><div className="breadcrumb">CivicFix <span>/</span> <b>Community portal</b></div></div><div className="top-actions"><div className="online-pill"><i/> Live community</div><div className="user-menu"><div className="avatar">{(profile?.full_name || session?.user?.email || 'U').slice(0,1).toUpperCase()}</div><div className="user-meta"><b>{profile?.full_name || 'Resident'}</b><small>{profile?.role === 'admin' ? 'Administrator' : 'Citizen account'}</small></div><button className="icon-btn logout-btn" onClick={logout} title="Sign out"><LogOut size={17}/></button></div></div></header><div className="page-content">{children}<footer className="footer">© {new Date().getFullYear()} CivicFix <span>·</span> Built for better neighbourhoods <span>·</span> <b>Swapno Labs</b></footer></div>
    <nav className="mobile-nav">{links.filter(x=>x.to!=='/admin').slice(0,4).map(({to,label,icon:Icon})=><NavLink key={to} to={to} className={({isActive})=>isActive?'mobile-active':''}><Icon size={19}/><span>{label==='Explore issues'?'Explore':label==='Report an issue'?'Report':label==='My reports'?'My reports':'Home'}</span></NavLink>)}</nav>
    </main>
  </div>
}
