import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '@/services/api'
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
  ChevronDown
} from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { getToken } from '@/services/api'

export default function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const userName = user?.name || 'Client GoRéparr'
  const userEmail = user?.email || user?.phone || 'client@goreparr.bj'
  const userInitials = userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'CL'
  const token = getToken()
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
      navigate('/login', { replace: true })
    }
  }

  useEffect(() => {
    if (!loading && !token) {
      navigate('/login', { replace: true })
    } else if (token) {
      api.get('/orders')
        .then((data) => {
          const list = Array.isArray(data) ? data : (data?.orders || data?.data || [])
          const inProgress = list.filter(o => o.status === 'en_cours' || o.status === 'en_route' || o.status === 'en_attente').length
          setInProgressCount(inProgress)
        })
        .catch(() => {}) // Silent fail for sidebar
    }
  }, [token, loading, navigate])

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Tableau de bord', badge: null },
    { path: '/dashboard/orders', icon: ShoppingBag, label: 'Mes interventions', badge: inProgressCount > 0 ? `${inProgressCount} en cours` : null },
    { path: '/dashboard/order', icon: Wrench, label: 'Commander un artisan', badge: null },
    { path: '/dashboard/profile', icon: User, label: 'Mon profil', badge: null },
    { path: '/dashboard/become-artisan', icon: Briefcase, label: 'Devenir artisan', badge: 'Pro' }
  ]

  const mobileNavItems = [
    { path: '/dashboard', icon: Home, label: 'Accueil' },
    { path: '/dashboard/orders', icon: ShoppingBag, label: 'Commandes' },
    { path: '/dashboard/order', icon: Wrench, label: 'Commander' },
    { path: '/dashboard/profile', icon: User, label: 'Profil' },
    { path: '/dashboard/become-artisan', icon: Briefcase, label: 'Pro' }
  ]

  const mockNotifications = [
    {
      id: 1,
      title: 'Artisan en route',
      description: 'Pierre M. (Plomberie) arrive dans ~15 minutes.',
      time: 'Il y a 5 min',
      unread: true,
      type: 'info'
    },
    {
      id: 2,
      title: 'Devis validé',
      description: 'Votre devis #GR-8840 pour l\'électricité a été approuvé.',
      time: 'Il y a 1 heure',
      unread: true,
      type: 'success'
    },
    {
      id: 3,
      title: 'Intervention terminée',
      description: 'Merci d\'avoir évalué la prestation de Marc D.',
      time: 'Hier, 14:30',
      unread: false,
      type: 'neutral'
    }
  ]

  const isActive = (path) => {
    return location.pathname === path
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

      {/* Sidebar (Desktop & Drawer Mobile) */}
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
            <Link to="/dashboard" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight text-white flex items-center gap-1.5">
                  GoRéparr <span className="text-xs px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 font-semibold border border-orange-500/30">PRO</span>
                </span>
                <p className="text-[11px] text-slate-400 font-medium">Plateforme d'artisans certifiés</p>
              </div>
            </Link>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Service Guarantee Badge */}
          <div className="mx-4 mt-5 p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-200">Garantie Intervention</p>
              <p className="text-[11px] text-slate-400">Artisans vérifiés & assurés</p>
            </div>
          </div>

          {/* Mode Switcher Banner for Artisan Account */}
          {(user?.role === 'artisan' || user?.role === 'admin') && (
            <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg space-y-2 text-left">
              <div>
                <p className="text-xs font-black flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4" /> Mode Artisan Actif
                </p>
                <p className="text-[10px] text-orange-100 mt-0.5">Accédez à votre radar de dépannage et solde pro.</p>
              </div>
              <Link 
                to="/artisans"
                onClick={() => setSidebarOpen(false)}
                className="w-full block text-center py-1.5 rounded-xl bg-white text-orange-600 font-extrabold text-xs hover:bg-orange-50 transition-colors shadow-sm"
              >
                Basculeur en Mode Pro ➔
              </Link>
            </div>
          )}

          {/* Navigation Items */}
          <nav className="px-4 mt-6 space-y-1.5">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Menu Principal</p>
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
                      active ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-800 text-slate-400'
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
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-slate-700 to-slate-600 flex items-center justify-center font-bold text-white text-sm shadow">
                {userInitials}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-slate-100">{userName}</p>
                <p className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Client Particulier
                </p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/login')}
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

            {/* Search Bar */}
            <div className="hidden sm:flex items-center relative w-72 md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
              <input
                type="text"
                placeholder="Rechercher un service, artisan, commande..."
                className="w-full pl-10 pr-12 py-2 text-sm bg-slate-100/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
              />
              <span className="absolute right-3 text-[10px] font-mono font-semibold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded shadow-2xs">⌘K</span>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-3">
            {/* Mode Switcher for Artisans & Admins */}
            {(user?.role === 'artisan' || user?.role === 'admin') && (
              <Link to="/artisans">
                <button className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-xl text-xs font-black transition-all shadow-md">
                  <Briefcase className="w-4 h-4 text-white" />
                  <span>Espace Artisan ➔</span>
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
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-orange-500 rounded-full ring-2 ring-white"></span>
              </button>

              {/* Notification Popover */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-4 pb-3 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900 text-sm">Notifications</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">2 nouvelles</span>
                    </div>
                    <button className="text-[11px] text-orange-600 hover:underline font-medium">Tout marquer comme lu</button>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                    {mockNotifications.map((notif) => (
                      <div key={notif.id} className={`p-3.5 hover:bg-slate-50 transition-colors flex gap-3 ${notif.unread ? 'bg-orange-50/30' : ''}`}>
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          notif.type === 'info' ? 'bg-blue-100 text-blue-600' :
                          notif.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {notif.type === 'info' ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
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
                    <Link to="/dashboard/orders" onClick={() => setNotificationsOpen(false)} className="text-xs text-slate-600 hover:text-slate-900 font-medium">
                      Voir l'historique complet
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
                    <Link to="/dashboard/orders" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <ShoppingBag className="w-4 h-4 text-slate-400" /> Mes factures & commandes
                    </Link>
                    <a href="#help" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                      <HelpCircle className="w-4 h-4 text-slate-400" /> Assistance GoRéparr 24/7
                    </a>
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
