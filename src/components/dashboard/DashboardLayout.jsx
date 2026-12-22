import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { fetchInProgressOrdersCount } from '@/services/orders'
import { FEATURE_FLAGS } from '@/config/features'
import { 
  Wrench, 
  Home, 
  ShoppingBag, 
  User, 
  Briefcase, 
  LogOut, 
  Bell, 
  Search, 
  Plus, 
  ShieldCheck, 
  Menu, 
  X, 
  CheckCircle2, 
  Clock, 
  HelpCircle,
  ChevronDown,
  AlertTriangle,
  Gift,
  Receipt,
  Award
} from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import logoImg from '@/assets/LOGO8.png'
import { useDynamicNotifications, markNotificationsAsRead } from '@/hooks/useDynamicNotifications'
import AppLoader from '@/components/ui/AppLoader'

export default function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, isAuthenticated, logout } = useAuth()
  const { notifications: dynamicNotifications, unreadCount } = useDynamicNotifications()
  const userName = user?.name || user?.full_name || [user?.first_name || user?.prenom, user?.last_name || user?.nom].filter(Boolean).join(' ') || 'Client GoRéparr'
  const userEmail = user?.email || user?.phone || 'client@goreparr.bj'
  
  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'AK'
    const cleanName = name.replace(/\(.*?\)/g, '').replace(/[^\p{L}\s]/gu, '').trim()
    const parts = cleanName.split(/\s+/).filter(Boolean)
    if (parts.length === 0) return 'AK'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  const userInitials = getInitials(userName)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [inProgressCount, setInProgressCount] = useState(0)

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
    if (!loading && (!isAuthenticated || !user)) {
      navigate('/login', { replace: true })
      return
    }
    if (!isAuthenticated || !user) return

    let isMounted = true
    const controller = new AbortController()
    fetchInProgressOrdersCount({ signal: controller.signal })
      .then((count) => {
        if (isMounted) setInProgressCount(count)
      })
      .catch(() => {})

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [isAuthenticated, user?.id, loading, navigate])

  if (loading) {
    return (
      <AppLoader message="Chargement de votre espace GoRéparr..." />
    )
  }

  if (!isAuthenticated || !user) {
    return null
  }

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Tableau de bord', badge: null },
    { path: '/dashboard/orders', icon: ShoppingBag, label: 'Mes interventions', badge: inProgressCount > 0 ? `${inProgressCount}` : null },
    { path: '/dashboard/invoices', icon: Receipt, label: 'Mes factures PDF', badge: 'PDF' },
    { path: '/dashboard/bnpl', icon: Award, label: 'Score & BNPL', badge: '2x/3x' },
    { path: '/dashboard/notifications', icon: Bell, label: 'Notifications', badge: null },
    { path: '/dashboard/support', icon: HelpCircle, label: 'Support & Plaintes', badge: null },
    { path: '/dashboard/directory', icon: Search, label: 'Annuaire Artisans', badge: 'Avis' },
    { path: '/dashboard/order', icon: Wrench, label: 'Commander un artisan', badge: null },
    ...(FEATURE_FLAGS.V2_REFERRAL
      ? [{ path: '/dashboard/parrainage', icon: Gift, label: 'Parrainage', badge: 'Bonus' }]
      : []),
    { path: '/dashboard/profile', icon: User, label: 'Mon profil', badge: null },
    { path: '/dashboard/become-artisan', icon: Briefcase, label: 'Devenir artisan', badge: 'Pro' }
  ]

  const mobileNavItems = [
    { path: '/dashboard', icon: Home, label: 'Accueil' },
    { path: '/dashboard/orders', icon: ShoppingBag, label: 'Commandes' },
    { path: '/dashboard/notifications', icon: Bell, label: 'Notifs' },
    { path: '/dashboard/support', icon: HelpCircle, label: 'Support' },
    { path: '/dashboard/profile', icon: User, label: 'Profil' },
  ]

  const isActive = (path) => {
    return location.pathname === path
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

      {/* Sidebar (Desktop & Drawer Mobile) */}
      <aside className={`
        fixed md:sticky top-0 h-screen z-[60] shrink-0
        w-72 bg-[#0E3864] text-slate-200 flex flex-col justify-between
        transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        shadow-2xl md:shadow-none border-r border-slate-700/60 font-sans
      `}>
        {/* Top Logo Header */}
        <div className="p-6 border-b border-slate-700/60 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3 group">
            <img src={logoImg} alt="GoRéparr Logo" className="h-9 w-auto object-contain group-hover:scale-105 transition-transform" />
            <div>
              <span className="font-black text-lg text-white tracking-wider block font-heading">GoRéparr</span>
              <span className="text-[10px] font-bold text-orange-400 uppercase tracking-widest">Espace Client</span>
            </div>
          </Link>

          <button 
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation items */}
        <div className="px-4 py-6 space-y-1 flex-1 overflow-y-auto pb-10">
          {(user?.role === 'artisan' || user?.role === 'admin') && (
            <div className="mb-4 p-3 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-lg space-y-2 text-left">
              <p className="text-xs font-black flex items-center gap-1.5">
                <Briefcase className="w-4 h-4" /> Mode Artisan Actif
              </p>
              <p className="text-[10px] text-emerald-100">Votre compte artisan est validé par l'administration.</p>
              <Link 
                to="/artisans"
                onClick={() => setSidebarOpen(false)}
                className="w-full block text-center py-1.5 rounded-xl bg-white text-teal-800 font-extrabold text-xs hover:bg-emerald-50 transition-colors shadow-sm"
              >
                Accéder à l'Espace Pro ➔
              </Link>
            </div>
          )}

          <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Menu Principal</p>
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.path)
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center justify-between px-4 py-3 rounded-2xl font-semibold text-xs transition-all duration-200 group
                  ${active 
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25' 
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </div>

        {/* User Card Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/40 pb-6 md:pb-4">
          <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-orange-500/20 text-orange-400 font-bold text-xs flex items-center justify-center border border-orange-500/30 shrink-0">
                {userInitials}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate">{userName}</p>
                <p className="text-[10px] text-slate-400 truncate">{userEmail}</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              title="Se déconnecter"
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-xl transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div>
              <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">Espace Membre GoRéparr</h2>
              <p className="text-[11px] text-slate-500 hidden sm:block">Trouvez rapidement un artisan certifié au Bénin</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {(user?.role === 'artisan' || user?.role === 'admin') && (
              <Link to="/artisans">
                <button className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black transition-all shadow-md">
                  <Briefcase className="w-4 h-4 text-white" />
                  <span className="hidden sm:inline">Espace Artisan ➔</span>
                </button>
              </Link>
            )}

            {/* Quick Action Button */}
            <Link to="/dashboard/order">
              <button className="hidden md:flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-medium transition-all shadow-sm">
                <Plus className="w-4 h-4 text-orange-400" />
                <span>Demander un dépannage</span>
              </button>
            </Link>

            {/* Notification Drawer Button */}
            <div className="relative">
              <button 
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className={`p-2.5 rounded-xl border transition-all relative ${
                  notificationsOpen 
                    ? 'bg-orange-50 border-orange-200 text-orange-600' 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] font-extrabold w-4 h-4 rounded-full ring-2 ring-white flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Redesigned */}
              {notificationsOpen && (
                <div className="absolute right-0 sm:right-0 mt-3 w-[calc(100vw-2rem)] max-w-xs sm:max-w-sm bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/90 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200 font-sans">
                  <div className="px-4 pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider font-heading">Notifications</h3>
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-[#FD6D00]/10 text-[#FD6D00]">
                        {dynamicNotifications.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => markNotificationsAsRead(dynamicNotifications.map(n => n.id))} 
                        className="text-[11px] text-[#0E3864] hover:text-[#FD6D00] font-bold transition-colors"
                      >
                        Tout lire
                      </button>
                      <button onClick={() => setNotificationsOpen(false)} className="text-[11px] text-slate-400 hover:text-slate-700 font-medium">✕</button>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100/80 max-h-80 overflow-y-auto text-left">
                    {dynamicNotifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400 font-medium">
                        Aucune notification récente.
                      </div>
                    ) : (
                      dynamicNotifications.map((notif) => (
                        <Link 
                          key={notif.id} 
                          to={notif.link || '/dashboard'}
                          onClick={() => {
                            markNotificationsAsRead([notif.id])
                            setNotificationsOpen(false)
                          }}
                          className={`p-3.5 hover:bg-slate-50/90 transition-all flex gap-3 block relative group ${
                            notif.unread ? 'bg-[#FD6D00]/5 border-l-2 border-[#FD6D00]' : ''
                          }`}
                        >
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-xs ${
                            notif.type === 'danger' ? 'bg-red-100 text-red-600 border border-red-200' :
                            notif.type === 'success' ? 'bg-emerald-100 text-emerald-600 border border-emerald-200' : 'bg-sky-100 text-sky-700 border border-sky-200'
                          }`}>
                            {notif.type === 'danger' ? <AlertTriangle className="w-4 h-4" /> : notif.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                          </div>
                          <div className="flex-1 text-left min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 truncate font-heading">{notif.title}</p>
                              <span className="text-[10px] text-slate-400 shrink-0 font-medium">{notif.time}</span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5 leading-snug line-clamp-2">{notif.description}</p>
                          </div>
                          {notif.unread && (
                            <span className="w-2 h-2 rounded-full bg-[#FD6D00] shrink-0 self-center" />
                          )}
                        </Link>
                      ))
                    )}
                  </div>

                  <div className="pt-2 px-4 border-t border-slate-100 text-center flex justify-center items-center text-xs">
                    <Link to="/dashboard/notifications" onClick={() => setNotificationsOpen(false)} className="text-[#FD6D00] hover:text-[#E06000] font-black tracking-wide text-xs">
                      Voir toutes les notifications →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl border border-slate-200/90 hover:bg-slate-50 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-slate-900 to-slate-700 text-white font-semibold text-xs flex items-center justify-center">
                  {userInitials}
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-left">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-900">{userName}</p>
                    <p className="text-xs text-slate-500 truncate">{userEmail}</p>
                  </div>
                  <div className="py-1">
                    <Link to="/dashboard/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <User className="w-4 h-4 text-slate-400" /> Mon profil & réglages
                    </Link>
                    <Link to="/dashboard/invoices" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Receipt className="w-4 h-4 text-slate-400" /> Mes factures PDF
                    </Link>
                    <Link to="/dashboard/orders" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <ShoppingBag className="w-4 h-4 text-slate-400" /> Mes commandes
                    </Link>
                    <Link to="/dashboard/support" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <HelpCircle className="w-4 h-4 text-slate-400" /> Support & Plaintes GoRéparr
                    </Link>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button 
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" /> Se déconnecter
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Page Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Smartphone Bottom Navigation Bar with Elevated Active Icon */}
        <div className={`md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0E3864]/95 border-t border-slate-700/60 backdrop-blur-xl py-2 px-3 items-center justify-around shadow-2xl ${
          sidebarOpen ? 'hidden' : 'flex'
        }`}>
          {mobileNavItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.path
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-all transform ${
                  active 
                    ? '-translate-y-2 bg-[#FD6D00] text-white font-extrabold shadow-lg shadow-[#FD6D00]/40 ring-4 ring-[#0E3864]' 
                    : 'text-slate-300 hover:text-white font-semibold'
                }`}
              >
                <Icon className={`transition-all ${active ? 'w-6 h-6 text-white' : 'w-5 h-5 text-slate-300'}`} />
                <span className="text-[10px] tracking-tight font-heading">{item.label}</span>
              </Link>
            )
          })}
        </div>

      </div>
    </div>
  )
}
