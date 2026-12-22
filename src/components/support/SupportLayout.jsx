import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  Headphones, 
  UserCheck, 
  HelpCircle, 
  LogOut, 
  Bell, 
  Menu, 
  X, 
  ChevronDown, 
  Activity, 
  User 
} from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { CAPABILITIES, hasCapability } from '@/auth/permissions'
import { api } from '@/services/api'
import logoImg from '@/assets/LOGO8.png'
import { useDynamicNotifications } from '@/hooks/useDynamicNotifications'
import AppLoader from '@/components/ui/AppLoader'

export default function SupportLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, isAuthenticated, logout } = useAuth()
  const { notifications: dynamicNotifications, unreadCount } = useDynamicNotifications()
  const isAllowed = isAuthenticated && hasCapability(user, CAPABILITIES.PORTAL_SUPPORT)
  
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [stats, setStats] = useState(null)
  const [pendingComplaintsCount, setPendingComplaintsCount] = useState(0)

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()
    if (isAllowed) {
      api.get('/admin/stats', { signal: controller.signal })
        .then((res) => {
          if (!isMounted) return
          const payload = res?.data || res
          setStats(payload)
          if (typeof payload?.complaints?.pending === 'number') {
            setPendingComplaintsCount(payload.complaints.pending)
          }
        })
        .catch(() => {})

      api.get('/admin/complaints?status=en_attente,ouvert&per_page=1', { signal: controller.signal })
        .then((res) => {
          if (!isMounted) return
          if (typeof res?.meta?.total === 'number') {
            setPendingComplaintsCount(res.meta.total)
            return
          }
          if (typeof res?.total === 'number') {
            setPendingComplaintsCount(res.total)
            return
          }
          const list = Array.isArray(res) ? res : (res?.data || [])
          setPendingComplaintsCount(list.filter(c => c.status === 'en_attente' || c.status === 'ouvert').length)
        })
        .catch(() => {})
    }
    return () => {
      isMounted = false
      controller.abort()
    }
  }, [isAllowed, user?.id])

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
    if (!loading && !isAllowed) {
      navigate('/login', { replace: true })
    }
  }, [isAllowed, loading, navigate])

  if (loading) {
    return (
      <AppLoader message="Vérification de la session Service Client..." />
    )
  }

  if (!isAllowed) {
    return null
  }

  const pendingArtisansCount = stats?.artisans?.pending ?? 0

  const navItems = [
    { path: '/service-client', label: 'Espace Service Client', icon: Headphones },
    { 
      path: '/service-client/artisans', 
      label: 'Validation Candidatures', 
      icon: UserCheck, 
      badge: pendingArtisansCount > 0 ? `${pendingArtisansCount}` : undefined,
      badgeColor: pendingArtisansCount > 0 ? 'bg-amber-500 text-white' : 'bg-slate-800 text-slate-400'
    },
    { 
      path: '/service-client/complaints', 
      label: 'Plaintes & Réclamations', 
      icon: HelpCircle, 
      badge: pendingComplaintsCount > 0 ? `${pendingComplaintsCount}` : undefined,
      badgeColor: 'bg-rose-500 text-white font-bold'
    },
    { 
      path: '/service-client/notifications', 
      label: 'Notifications', 
      icon: Bell, 
      badge: unreadCount > 0 ? `${unreadCount}` : undefined,
      badgeColor: 'bg-orange-500 text-white font-bold'
    },
    { 
      path: '/service-client/profile', 
      label: 'Mon Profil', 
      icon: User 
    },
  ]

  const isActive = (path) => {
    if (path === '/service-client') {
      return location.pathname === '/service-client'
    }
    return location.pathname.startsWith(path)
  }

  return (
    <div className="min-h-screen bg-slate-100 flex font-sans antialiased text-slate-800">
      
      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`
        fixed md:sticky top-0 left-0 h-screen w-72 bg-[#0E3864] text-white flex flex-col justify-between z-50 transition-transform duration-300 shadow-2xl
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div>
          {/* Brand Header */}
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-700/60">
            <Link to="/service-client" className="flex items-center gap-3">
              <img src={logoImg} alt="GoRéparr Logo" className="h-10 w-auto object-contain" />
              <div>
                <span className="text-base font-extrabold tracking-tight font-heading text-white">GoRéparr</span>
                <span className="block text-[10px] font-bold text-amber-400 uppercase tracking-wider">Service Client</span>
              </div>
            </Link>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Status Indicator */}
          <div className="mx-4 mt-5 p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
              <Activity className="w-4 h-4 animate-pulse" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                Support En Ligne <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              </p>
              <p className="text-[11px] text-slate-400">Prise en charge plaintes & artisans</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 mt-6 space-y-1.5">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Pôle Service Client</p>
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
                      ? 'bg-slate-800 text-[#FD6D00] font-bold border-l-4 border-[#FD6D00] pl-3 shadow-inner'
                      : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#FD6D00]' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      item.badgeColor || (active ? 'bg-orange-500/20 text-[#FD6D00]' : 'bg-slate-800 text-slate-400')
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
        <div className="p-4 border-t border-slate-700/60">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header */}
        <header className="h-20 bg-white border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 font-heading">
                Centre de Gestion Service Client
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">
                Validation des candidatures artisans & traitement des réclamations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* User Profile Menu */}
            <div className="relative">
              <button 
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-600 text-white font-extrabold text-xs flex items-center justify-center shadow">
                  SAV
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-bold text-slate-900">{user?.name || 'Service Client'}</p>
                  <p className="text-[10px] text-slate-500">Rôle : Support</p>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 text-left">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">{user?.name || 'Chargée Service Client'}</p>
                    <p className="text-[10px] text-slate-500">{user?.email || 'support@goreparr.bj'}</p>
                  </div>
                  <div className="py-1">
                    <Link 
                      to="/service-client/profile" 
                      onClick={() => setUserMenuOpen(false)}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <User className="w-4 h-4 text-slate-400" /> Mon Profil
                    </Link>
                  </div>
                  <div className="pt-1 border-t border-slate-100">
                    <button 
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" /> Déconnexion
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 sm:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>

    </div>
  )
}
