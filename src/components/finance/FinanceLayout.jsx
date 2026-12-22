import { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  DollarSign, 
  BookOpen, 
  FileText, 
  Users, 
  Landmark, 
  TrendingUp, 
  LogOut, 
  Bell, 
  Menu, 
  X, 
  ChevronDown, 
  Activity, 
  User,
  CreditCard,
  Scale,
  Receipt
} from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { CAPABILITIES, hasCapability } from '@/auth/permissions'
import { api } from '@/services/api'
import logoImg from '@/assets/LOGO8.png'
import { useDynamicNotifications } from '@/hooks/useDynamicNotifications'
import AppLoader from '@/components/ui/AppLoader'

export default function FinanceLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, loading, isAuthenticated, logout } = useAuth()
  const { unreadCount } = useDynamicNotifications()
  const isAllowed = isAuthenticated && hasCapability(user, CAPABILITIES.PORTAL_FINANCE)
  
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()
    if (isAllowed) {
      api.get('/admin/stats', { signal: controller.signal })
        .then((res) => {
          if (!isMounted) return
          setStats(res?.data || res)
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
      <AppLoader message="Vérification de la session Direction Financière..." />
    )
  }

  if (!isAllowed) {
    return null
  }

  const pendingPayoutsCount = stats?.payouts?.pending_count ?? 0

  const navItems = [
    { path: '/direction-financiere', label: 'Direction Financière (DAF)', icon: Scale },
    { 
      path: '/direction-financiere/syscohada', 
      label: 'Comptabilité SYSCOHADA', 
      icon: BookOpen, 
      badge: 'Auto' 
    },
    {
      path: '/direction-financiere/transactions',
      label: 'Flux & Transactions',
      icon: Receipt,
      badge: 'Audit'
    },
    { 
      path: '/direction-financiere/fiscalite', 
      label: 'Fiscalité Bénin (DGI & e-MECeF)', 
      icon: FileText, 
      badge: '18% TVA' 
    },
    { 
      path: '/direction-financiere/tresorerie', 
      label: 'Trésorerie & Banque', 
      icon: Landmark 
    },
    { 
      path: '/direction-financiere/payouts', 
      label: 'Virements Mobile Money', 
      icon: CreditCard,
      badge: pendingPayoutsCount > 0 ? `${pendingPayoutsCount}` : undefined,
      badgeColor: 'bg-amber-500 text-white'
    },
    { 
      path: '/direction-financiere/notifications', 
      label: 'Notifications', 
      icon: Bell, 
      badge: unreadCount > 0 ? `${unreadCount}` : undefined,
      badgeColor: 'bg-orange-500 text-white font-bold'
    },
    { 
      path: '/direction-financiere/profile', 
      label: 'Mon Profil', 
      icon: User 
    },
  ]

  const isActive = (path) => {
    if (path === '/direction-financiere') {
      return location.pathname === '/direction-financiere'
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
            <Link to="/direction-financiere" className="flex items-center gap-3">
              <img src={logoImg} alt="GoRéparr Logo" className="h-10 w-auto object-contain" />
              <div>
                <span className="text-base font-extrabold tracking-tight font-heading text-white">GoRéparr</span>
                <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Direction Financière</span>
              </div>
            </Link>
            <button 
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Legal Compliance Badge */}
          <div className="mx-4 mt-5 p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                SYSCOHADA & CGI Bénin <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              </p>
              <p className="text-[11px] text-slate-400">Conformité légale & DGI active</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 mt-6 space-y-1.5">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Gestion Financière & Fiscale</p>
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
                Direction Financière & Comptable
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">
                Supervision globale de l'entreprise • Droit OHADA & Réglementation République du Bénin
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
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center shadow">
                  DAF
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-bold text-slate-900">{user?.name || 'Responsable Finance'}</p>
                  <p className="text-[10px] text-slate-500">Rôle : DAF / Finance</p>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 text-left">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">{user?.name || 'Directeur Financier'}</p>
                    <p className="text-[10px] text-slate-500">{user?.email || 'finance@goreparr.bj'}</p>
                  </div>
                  <div className="py-1">
                    <Link 
                      to="/finance/profile" 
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
