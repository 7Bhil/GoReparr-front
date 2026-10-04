import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  Wrench, 
  LayoutDashboard, 
  Radio, 
  Wallet, 
  UserCheck, 
  LogOut, 
  Bell, 
  ShieldCheck, 
  Menu, 
  X, 
  Star, 
  Power, 
  Home,
  User,
  HelpCircle
} from 'lucide-react'
import { api, getToken } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import logoImg from '@/assets/LOGO8.png'
import { useDynamicNotifications } from '@/hooks/useDynamicNotifications'

export default function ArtisanLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const { notifications, unreadCount } = useDynamicNotifications()
  const token = getToken()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [artisan, setArtisan] = useState(null)

  useEffect(() => {
    let isMounted = true
    api.get('/artisan/profile')
      .then((res) => {
        if (!isMounted) return
        const artData = res?.artisan || res?.data || res
        setArtisan(artData)
        if (artData?.is_available !== undefined) {
          setIsOnline(Boolean(artData.is_available))
        }
      })
      .catch((err) => {
        console.warn('[ArtisanLayout] Profile notice:', err.message)
      })
    return () => { isMounted = false }
  }, [])

  const handleLogout = async () => {
    try {
      await logout()
    } catch (err) {
      console.warn('Logout warning:', err)
    } finally {
      navigate('/', { replace: true })
    }
  }

  useEffect(() => {
    if (!loading) {
      if (!token || !user) {
        navigate('/', { replace: true })
      } else {
        api.get('/artisan/status')
          .then((res) => {
            const statusObj = res.status || res
            if (res.artisan) {
              setArtisan(res.artisan)
              setIsOnline(Boolean(res.artisan.is_available))
            }
            if (user.role !== 'artisan' && user.role !== 'admin' && statusObj?.verification_status !== 'approved') {
              navigate('/dashboard', { replace: true })
            }
          })
          .catch(() => {
            if (user.role !== 'artisan' && user.role !== 'admin') {
              navigate('/dashboard', { replace: true })
            }
          })
      }
    }
  }, [token, user, loading, navigate])

  const isArtisanAuthorized = user?.role === 'artisan' || user?.role === 'admin'

  if (loading || (!isArtisanAuthorized && !artisan)) {
    return (
      <div className="min-h-screen bg-[#0E3864] flex flex-col items-center justify-center p-6 text-white font-sans">
        <img src={logoImg} alt="GoRéparr Logo" className="w-16 h-16 object-contain animate-pulse mb-4" />
        <div className="text-xs font-bold text-slate-300">Vérification de l'espace artisan...</div>
      </div>
    )
  }

  if (!token || !user || !isArtisanAuthorized) {
    return null
  }

  const handleToggleOnline = async () => {
    const nextState = !isOnline
    setIsOnline(nextState)
    try {
      await api.patch('/artisan/availability', { is_available: nextState })
    } catch (err) {
      console.error('Error toggling availability:', err)
    }
  }

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'AP'
    const cleanName = name.replace(/\(.*?\)/g, '').replace(/[^\p{L}\s]/gu, '').trim()
    const parts = cleanName.split(/\s+/).filter(Boolean)
    if (parts.length === 0) return 'AP'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  const navItems = [
    { path: '/artisans', icon: LayoutDashboard, label: 'Tableau de bord', badge: null },
    { path: '/artisans/requests', icon: Radio, label: 'Missions en direct', badge: 'Radar Active', isPrimary: true },
    { path: '/artisans/earnings', icon: Wallet, label: 'Portefeuille & Gains', badge: null },
    { path: '/artisans/notifications', icon: Bell, label: 'Notifications', badge: null },
    { path: '/artisans/support', icon: HelpCircle, label: 'Support & Plaintes', badge: null },
    { path: '/artisans/profile', icon: UserCheck, label: 'Profil Pro & CNI', badge: artisan?.verification_status === 'approved' ? 'Certifié' : 'En attente' }
  ]

  const mobileNavItems = [
    { path: '/artisans', icon: LayoutDashboard, label: 'Accueil' },
    { path: '/artisans/requests', icon: Radio, label: 'Missions' },
    { path: '/artisans/notifications', icon: Bell, label: 'Notifs' },
    { path: '/artisans/support', icon: HelpCircle, label: 'Support' },
    { path: '/artisans/profile', icon: UserCheck, label: 'Profil' }
  ]

  const isActive = (itemPath) => {
    const normCurrent = location.pathname.replace('/artisan-dashboard', '/artisans')
    const normTarget = itemPath.replace('/artisan-dashboard', '/artisans')
    return normCurrent === normTarget
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-800 font-sans antialiased pb-20 md:pb-0">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[55] md:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar (Desktop & Mobile Drawer) */}
      <aside 
        className={`
          fixed md:sticky top-0 h-screen z-[60] shrink-0 w-72 bg-[#0E3864] text-white flex flex-col justify-between 
          transform transition-transform duration-300 ease-in-out border-r border-slate-700/60 overflow-y-auto font-sans
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div>
          {/* Logo Section */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-700/60 shrink-0">
            <Link to="/artisans" className="flex items-center gap-3 group">
              <img src={logoImg} alt="GoRéparr Logo" className="h-9 w-auto object-contain group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5 font-heading">
                  GoRéparr <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">ARTISAN</span>
                </span>
                <p className="text-[11px] text-slate-300 font-medium">Espace Partenaire Certifié</p>
              </div>
            </Link>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Mode Switcher Banner: Return to Client Space */}
          <div className="mx-4 mt-4 p-3 rounded-2xl bg-slate-800 border border-slate-700/80 flex items-center justify-between text-left shadow-sm">
            <div>
              <p className="text-xs font-black text-white flex items-center gap-1">
                <Home className="w-3.5 h-3.5 text-orange-400" /> Mode Client
              </p>
              <p className="text-[10px] text-slate-400 font-medium">Commander un dépannage</p>
            </div>
            <Link 
              to="/dashboard"
              className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs transition-colors shadow"
            >
              Client ➔
            </Link>
          </div>

          {/* Status Switch Toggle */}
          <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-inner flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl transition-colors ${isOnline ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                <Power className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-white">Disponibilité</p>
                <p className={`text-[11px] font-semibold flex items-center gap-1.5 ${isOnline ? 'text-emerald-400' : 'text-slate-400'}`}>
                  <span className={`inline-block w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                  {isOnline ? 'En Ligne (Radar actif)' : 'Hors Ligne'}
                </p>
              </div>
            </div>
            <button 
              onClick={handleToggleOnline}
              className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-1 ${isOnline ? 'bg-emerald-500' : 'bg-slate-700'}`}
            >
              <span className={`w-4 h-4 rounded-full bg-white transition-transform ${isOnline ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Profile Status Badge */}
          <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/80 flex items-center justify-between text-left">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Statut Dossier</p>
              <p className="text-sm font-black text-white mt-0.5">
                {artisan?.verification_status === 'approved' ? 'Artisan Certifié' : 'En Validation'}
              </p>
            </div>
            <Link to="/artisans/profile">
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition-colors">
                Profil
              </span>
            </Link>
          </div>

          {/* Navigation Items */}
          <nav className="px-4 mt-6 space-y-1.5 pb-10">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Espace Pro</p>
            {navItems.map((item) => {
              const active = isActive(item.path)
              const Icon = item.icon

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all
                    ${active
                      ? 'bg-slate-800 text-orange-400 font-semibold border-l-4 border-orange-500 pl-3 shadow-inner'
                      : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-orange-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.isPrimary ? 'bg-orange-500 text-white' : active ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Sidebar Footer Profile */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/50 shrink-0 mt-auto">
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white font-bold text-xs flex items-center justify-center shadow">
                {getInitials(user?.name || artisan?.workshop_name)}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-white flex items-center gap-1">
                  {user?.name || artisan?.workshop_name || 'Artisan GoRéparr'} <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                </p>
                <p className="text-[10px] text-amber-400 font-semibold flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {artisan?.rating || '5.0'}/5
                </p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              title="Déconnexion"
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:ml-72 flex flex-col min-w-0 min-h-screen">
        {/* Top Header */}
        <header className="h-20 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 focus:outline-none"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Quick Online Status Badge Header */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold">
              <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
              <span className={isOnline ? 'text-emerald-700' : 'text-slate-600'}>
                {isOnline ? 'En Ligne (Dépannages actifs)' : 'Hors Ligne'}
              </span>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-3">
            {/* Notifications Button */}
            <Link to="/artisans/notifications" className="relative p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-all">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] font-extrabold w-4 h-4 rounded-full ring-2 ring-white flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </Link>

            {/* Switch to Client Space Button */}
            <Link to="/dashboard">
              <button className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-all shadow-sm">
                <Home className="w-4 h-4 text-orange-400" />
                <span>Espace Client ➔</span>
              </button>
            </Link>

            {/* Quick Balance Link */}
            <Link to="/artisans/earnings">
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold shadow-2xs">
                <Wallet className="w-4 h-4 text-emerald-600" />
                <span>Gains & Solde</span>
              </div>
            </Link>
          </div>
        </header>

        {/* Dynamic Nested Route Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className={`md:hidden fixed bottom-0 left-0 right-0 bg-[#0E3864] border-t border-slate-700/60 z-40 px-3 py-2 items-center justify-around shadow-lg font-sans ${
        sidebarOpen ? 'hidden' : 'flex'
      }`}>
        {mobileNavItems.map((item) => {
          const active = isActive(item.path)
          const Icon = item.icon

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-1 p-1 rounded-xl text-xs transition-colors ${
                active ? 'text-[#FD6D00] font-extrabold' : 'text-slate-300 font-medium hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-[#FD6D00]' : 'text-slate-300'}`} />
              <span className="text-[10px] font-heading">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
