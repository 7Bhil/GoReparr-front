import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  Wrench, 
  LayoutDashboard, 
  ShoppingBag, 
  UserCheck, 
  Users, 
  Layers, 
  CreditCard, 
  Settings, 
  LogOut, 
  Bell, 
  Search, 
  ShieldCheck, 
  Menu, 
  X, 
  ChevronDown,
  Activity,
  AlertTriangle,
  Clock,
  HelpCircle,
  User,
  KeyRound
} from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { api, getToken } from '@/services/api'
import logoImg from '@/assets/LOGO8.png'
import { useDynamicNotifications, markNotificationsAsRead } from '@/hooks/useDynamicNotifications'
import AppLoader from '@/components/ui/AppLoader'

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const { notifications: dynamicNotifications, unreadCount } = useDynamicNotifications()
  const token = getToken()
  
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    let isMounted = true
    const isStaff = user?.role === 'admin' || user?.role === 'moderator'
    if (token && isStaff) {
      if (token.startsWith('mock_')) {
        setStats({
          total_users: 142,
          total_artisans: 38,
          pending_artisans: 5,
          total_orders: 89,
          total_gmv: 1450000,
          net_commission: 217500
        })
        return
      }
      api.get('/admin/stats')
        .then((res) => {
          if (!isMounted) return
          setStats(res?.data || res)
        })
        .catch((err) => {
          console.warn('[AdminLayout] Failed to load admin stats for badges:', err.message)
          if (isMounted) {
            setStats({
              total_users: 142,
              total_artisans: 38,
              pending_artisans: 5,
              total_orders: 89,
              total_gmv: 1450000,
              net_commission: 217500
            })
          }
        })
    }
    return () => { isMounted = false }
  }, [token, user])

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
      const isStaff = user?.role === 'admin' || user?.role === 'moderator'
      if (!token || !user || !isStaff) {
        navigate('/login', { replace: true })
      }
    }
  }, [token, user, loading, navigate])

  if (loading) {
    return (
      <AppLoader message="Vérification de la session..." />
    )
  }

  const isStaff = user?.role === 'admin' || user?.role === 'moderator'
  if (!token || !user || !isStaff) {
    return null
  }

  const pendingArtisansCount = stats?.artisans?.pending ?? 0
  const totalOrdersCount = stats?.orders?.total ?? 0
  const totalClientsCount = stats?.users?.total_clients ?? 0
  const pendingPayoutsCount = stats?.payouts?.pending_count ?? 0

  const navItems = [
    { path: '/go', label: 'Tableau de Bord', icon: LayoutDashboard },
    { 
      path: '/go/orders', 
      label: 'Gestion Commandes', 
      icon: ShoppingBag, 
      badge: `${totalOrdersCount}`
    },
    { 
      path: '/go/artisans', 
      label: 'Artisans & Validation', 
      icon: UserCheck, 
      badge: pendingArtisansCount > 0 ? `${pendingArtisansCount}` : undefined, 
      badgeColor: pendingArtisansCount > 0 ? 'bg-amber-500 text-white' : 'bg-slate-800 text-slate-400' 
    },
    { 
      path: '/go/users', 
      label: 'Clients Inscrits', 
      icon: Users, 
      badge: `${totalClientsCount}` 
    },
    { path: '/go/services', label: '6 Domaines & Tarifs', icon: Layers },
    { 
      path: '/go/payments', 
      label: 'Finances & Payouts', 
      icon: CreditCard, 
      badge: pendingPayoutsCount > 0 ? `${pendingPayoutsCount}` : '15%' 
    },
    { path: '/go/complaints', label: 'Réclamations & Support', icon: HelpCircle, badge: 'Tickets' },
    { 
      path: '/go/notifications', 
      label: 'Notifications Système', 
      icon: Bell, 
      badge: unreadCount > 0 ? `${unreadCount}` : undefined,
      badgeColor: 'bg-orange-500 text-white font-bold'
    },
    { path: '/go/settings', label: 'Paramètres Système', icon: Settings },
    { path: '/go/profile', label: 'Mon Profil & Sécurité', icon: User },
  ]

  const mockAdminNotifications = [
    {
      id: 1,
      title: pendingArtisansCount > 0 ? 'Dossiers artisans en attente' : 'Plateforme à jour',
      description: pendingArtisansCount > 0 ? `${pendingArtisansCount} nouvel(aux) artisan(s) en attente de vérification CNI/IFU.` : 'Tous les artisans ont été vérifiés.',
      time: 'En direct',
      unread: pendingArtisansCount > 0,
      type: pendingArtisansCount > 0 ? 'warning' : 'success'
    },
    {
      id: 2,
      title: 'Commandes globales',
      description: `${totalOrdersCount} commande(s) enregistrée(s) au total sur la plateforme.`,
      time: 'Aujourd\'hui',
      unread: false,
      type: 'info'
    }
  ]

  const isActive = (path) => {
    if (path === '/go') return location.pathname === '/go' || location.pathname === '/go/'
    return location.pathname.startsWith(path)
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-800 font-sans antialiased pb-20 md:pb-0">
      
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Admin Sidebar */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-50 w-72 bg-[#0E3864] text-white flex flex-col justify-between 
          transform transition-transform duration-300 ease-in-out border-r border-slate-700/60 overflow-y-auto font-sans
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div>
          {/* Logo & Admin Badge */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-700/60 shrink-0">
            <Link to="/go" className="flex items-center gap-3 group">
              <img src={logoImg} alt="GoRéparr Logo" className="h-9 w-auto object-contain group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5 font-heading">
                  GoRéparr <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30">ADMIN</span>
                </span>
                <p className="text-[11px] text-slate-300 font-medium">Console Centrale de Gestion</p>
              </div>
            </Link>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* System Status Banner */}
          <div className="mx-4 mt-5 p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
              <Activity className="w-4 h-4 animate-pulse" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                Système Opérationnel <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              </p>
              <p className="text-[11px] text-slate-400">Dispatch GPS Live & Payment Gateways OK</p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="px-4 mt-6 space-y-1.5">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Module d'Administration</p>
            {navItems.map((item) => {
              const active = isActive(item.path)
              const Icon = item.icon

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`
                    flex items-center justify-between px-3.5 py-3 rounded-2xl font-semibold text-xs transition-all
                    ${active
                      ? 'bg-slate-800 text-orange-400 font-bold border-l-4 border-orange-500 pl-3 shadow-inner'
                      : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-orange-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      item.badgeColor || (active ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-800 text-slate-400')
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/50 shrink-0 mt-auto">
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 to-orange-600 text-white font-extrabold text-xs flex items-center justify-center shadow">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'SA'}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-slate-100">{user?.name || 'Super Admin'}</p>
                <p className="text-[10px] text-red-400 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-red-400" /> Accès Directeur
                </p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              title="Déconnexion Admin"
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:ml-72 flex flex-col min-w-0 min-h-screen">
        
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 focus:outline-none"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Global Search Bar */}
            <div className="hidden sm:flex items-center relative w-72 md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                type="text"
                placeholder="Rechercher une commande #GR, un artisan, un client..."
                className="w-full pl-10 pr-12 py-2.5 text-xs font-medium bg-slate-100/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
              />
              <span className="absolute right-3 text-[10px] font-mono font-semibold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded">⌘K</span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            
            {/* Direct Link to Main Portal */}
            <Link to="/">
              <button className="hidden sm:flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all">
                <span>Voir le site public</span>
              </button>
            </Link>

            {/* Notifications Popover */}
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
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-extrabold w-4 h-4 rounded-full ring-2 ring-white flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 sm:right-0 mt-3 w-[calc(100vw-2rem)] max-w-xs sm:max-w-sm bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/90 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200 text-left font-sans">
                  <div className="px-4 pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider font-heading">Alertes Admin</h3>
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-[#FD6D00]/10 text-[#FD6D00]">
                        {unreadCount}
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
                  <div className="divide-y divide-slate-100/80 max-h-80 overflow-y-auto">
                    {dynamicNotifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400 font-medium">Aucune alerte administrative.</div>
                    ) : (
                      dynamicNotifications.map((notif) => (
                        <Link 
                          key={notif.id} 
                          to={notif.link || '/go'}
                          onClick={() => {
                            markNotificationsAsRead([notif.id])
                            setNotificationsOpen(false)
                          }}
                          className={`p-3.5 hover:bg-slate-50/90 transition-all flex gap-3 block relative group ${notif.unread ? 'bg-[#FD6D00]/5 border-l-2 border-[#FD6D00]' : ''}`}
                        >
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-xs ${
                            notif.type === 'danger' || notif.type === 'alert' ? 'bg-red-100 text-red-600 border border-red-200' :
                            notif.type === 'warning' ? 'bg-amber-100 text-amber-600 border border-amber-200' : 'bg-emerald-100 text-emerald-600 border border-emerald-200'
                          }`}>
                            {notif.type === 'danger' || notif.type === 'alert' ? <AlertTriangle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                          </div>
                          <div className="flex-1 text-left min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 truncate font-heading">{notif.title}</p>
                              <span className="text-[10px] text-slate-400 font-medium shrink-0">{notif.time}</span>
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
                  <div className="pt-2 px-4 border-t border-slate-100 text-center">
                    <Link 
                      to="/go/notifications" 
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs font-black text-[#FD6D00] hover:text-[#E06000] tracking-wide block py-1"
                    >
                      Voir toutes les alertes admin →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-slate-900 to-slate-800 text-white font-extrabold text-xs flex items-center justify-center">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : 'SA'}
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-left">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">{user?.name || (user?.role === 'moderator' ? 'Modérateur' : 'Super Administrateur')}</p>
                    <p className="text-[10px] text-slate-500">{user?.email || (user?.role === 'moderator' ? 'moderateur@goreparr.bj' : 'admin@goreparr.bj')}</p>
                    <span className="inline-block mt-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {user?.role === 'moderator' ? 'Modérateur' : 'Administrateur'}
                    </span>
                  </div>
                  <div className="py-1">
                    <Link to="/go/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <KeyRound className="w-4 h-4 text-orange-500" /> Mon Profil & Mot de passe
                    </Link>
                    <Link to="/go/settings" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Settings className="w-4 h-4 text-slate-400" /> Configuration Système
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

        {/* Dynamic Admin Sub-Page */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

    </div>
  )
}
