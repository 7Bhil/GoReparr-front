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
  CheckCircle2, 
  Clock, 
  HelpCircle,
  ChevronDown
} from 'lucide-react'
import { api, getToken } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

export default function ArtisanLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const token = getToken()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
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
      navigate('/login', { replace: true })
    }
  }

  useEffect(() => {
    if (!loading && (!token || (user && user.role !== 'artisan' && user.role !== 'admin'))) {
      navigate('/login', { replace: true })
    }
  }, [token, user, loading, navigate])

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
    if (!name) return 'AP'
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
  }

  const navItems = [
    { path: '/artisan-dashboard', icon: LayoutDashboard, label: 'Tableau de bord', badge: null },
    { path: '/artisan-dashboard/requests', icon: Radio, label: 'Missions en direct', badge: 'Radar Active', isPrimary: true },
    { path: '/artisan-dashboard/earnings', icon: Wallet, label: 'Portefeuille & Gains', badge: null },
    { path: '/artisan-dashboard/profile', icon: UserCheck, label: 'Profil Pro & CNI', badge: artisan?.verification_status === 'approved' ? 'Certifié' : 'En attente' }
  ]

  const mobileNavItems = [
    { path: '/artisan-dashboard', icon: LayoutDashboard, label: 'Accueil' },
    { path: '/artisan-dashboard/requests', icon: Radio, label: 'Missions' },
    { path: '/artisan-dashboard/earnings', icon: Wallet, label: 'Gains' },
    { path: '/artisan-dashboard/profile', icon: UserCheck, label: 'Profil' }
  ]

  const mockNotifications = [
    {
      id: 1,
      title: 'Nouvelle demande urgente !',
      description: 'Fuite d\'eau à Ouando (Porto-Novo) - 3 500 FCFA.',
      time: 'À l\'instant',
      unread: true,
      type: 'urgent'
    },
    {
      id: 2,
      title: 'Paiement MoMo reçu',
      description: 'Paiement de 12 500 FCFA crédité sur votre solde.',
      time: 'Il y a 45 min',
      unread: true,
      type: 'success'
    }
  ]

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-800 font-sans antialiased pb-20 md:pb-0">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar (Desktop & Mobile Drawer) */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-50 w-72 bg-[#0F172A] text-white flex flex-col justify-between 
          transform transition-transform duration-300 ease-in-out border-r border-slate-800 overflow-y-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div>
          {/* Logo Section */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-800/80 shrink-0">
            <Link to="/artisan-dashboard" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5">
                  GoRéparr <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">ARTISAN</span>
                </span>
                <p className="text-[11px] text-slate-400 font-medium">Espace Partenaire Certifié</p>
              </div>
            </Link>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Status Switch Toggle */}
          <div className="mx-4 mt-5 p-3.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-inner flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl transition-colors ${isOnline ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                <Power className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-white">Disponibilité</p>
                <p className={`text-[11px] font-semibold ${isOnline ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {isOnline ? '🟢 En Ligne (Recevez des dépannages)' : '🔴 Hors Ligne'}
                </p>
              </div>
            </div>
            <button 
              onClick={() => setIsOnline(!isOnline)}
              className={`w-12 h-6 rounded-full transition-colors relative flex items-center px-1 ${isOnline ? 'bg-emerald-500' : 'bg-slate-700'}`}
            >
              <span className={`w-4 h-4 rounded-full bg-white transition-transform ${isOnline ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>

          {/* Wallet Balance Card */}
          <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/80 flex items-center justify-between text-left">
            <div>
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Statut Profil</p>
              <p className="text-sm font-black text-white mt-0.5">
                {artisan?.verification_status === 'approved' ? 'Artisan Certifié' : 'En Validation'}
              </p>
            </div>
            <Link to="/artisan-dashboard/profile">
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition-colors">
                Profil
              </span>
            </Link>
          </div>

          {/* Navigation Items */}
          <nav className="px-4 mt-6 space-y-1.5">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Espace Pro</p>
            {navItems.map((item) => {
              const active = location.pathname === item.path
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
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {artisan?.rating || '4.9'}/5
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
                {isOnline ? 'En Ligne (Porto-Novo)' : 'Hors Ligne'}
              </span>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-3">
            {/* Quick Balance Counter Button */}
            <Link to="/artisan-dashboard/earnings">
              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold shadow-2xs">
                <Wallet className="w-4 h-4 text-emerald-600" />
                <span>145 000 FCFA</span>
              </div>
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
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-orange-500 rounded-full ring-2 ring-white"></span>
              </button>

              {/* Notification Popover */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-3 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 text-sm">Alertes Artisan</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">2 nouvelles</span>
                    </div>
                    <button className="text-[11px] text-orange-600 hover:underline font-medium">Tout marquer comme lu</button>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {mockNotifications.map((notif) => (
                      <div key={notif.id} className="p-3.5 hover:bg-slate-50 transition-colors flex gap-3 bg-orange-50/30">
                        <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0 mt-0.5">
                          <Radio className="w-4 h-4" />
                        </div>
                        <div className="flex-1 text-left">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold text-slate-900">{notif.title}</p>
                            <span className="text-[10px] text-slate-400">{notif.time}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 leading-snug">{notif.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 px-4 border-t border-slate-100 text-center">
                    <Link to="/artisan-dashboard/requests" onClick={() => setNotificationsOpen(false)} className="text-xs text-slate-600 hover:text-slate-900 font-medium">
                      Voir toutes les demandes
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
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-orange-500 to-amber-500 text-white font-semibold text-xs flex items-center justify-center">
                  KM
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-3 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-left">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-bold text-slate-900">Koffi Marius</p>
                    <p className="text-xs text-slate-500 truncate">Plombier Certifié • Haie Vive</p>
                  </div>
                  <div className="py-1">
                    <Link to="/artisan-dashboard/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <UserCheck className="w-4 h-4 text-slate-400" /> Mon profil pro & CNI
                    </Link>
                    <Link to="/artisan-dashboard/earnings" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <Wallet className="w-4 h-4 text-slate-400" /> Historique des virements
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

        {/* Smartphone Bottom Navigation Bar (Artisan Pro) */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0F172A]/95 border-t border-slate-800 backdrop-blur-xl py-2 px-3 flex items-center justify-around shadow-2xl">
          {mobileNavItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.path
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-all transform ${
                  active 
                    ? '-translate-y-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-extrabold shadow-lg shadow-orange-500/40 ring-4 ring-[#0F172A]' 
                    : 'text-slate-400 hover:text-white font-semibold'
                }`}
              >
                <Icon className={`transition-all ${active ? 'w-6 h-6 text-white' : 'w-5 h-5 text-slate-400'}`} />
                <span className="text-[10px] tracking-tight">{item.label}</span>
              </Link>
            )
          })}
        </div>

      </div>
    </div>
  )
}
