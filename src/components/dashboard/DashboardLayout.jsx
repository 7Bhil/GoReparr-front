import { Outlet, Link, useLocation } from 'react-router-dom'
import { Wrench, Home, ShoppingBag, User, Briefcase, LogOut } from 'lucide-react'

export default function DashboardLayout() {
  const location = useLocation()
  
  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Accueil' },
    { path: '/dashboard/orders', icon: ShoppingBag, label: 'Mes commandes' },
    { path: '/dashboard/order', icon: Wrench, label: 'Commander', isMain: true },
    { path: '/dashboard/profile', icon: User, label: 'Mon profil' },
    { path: '/dashboard/become-artisan', icon: Briefcase, label: 'Devenir artisan' }
  ]

  const isActive = (path) => {
    if (path === '/dashboard/order') return location.pathname === '/dashboard/order'
    return location.pathname === path
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
      {/* Desktop Navbar */}
      <nav className="hidden md:block bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/dashboard" className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-[#F97316] to-orange-600 p-2 rounded-lg">
                <Wrench className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-[#1E3A5F] to-[#F97316] bg-clip-text text-transparent">
                GoRéparr
              </span>
            </Link>

            {/* Navigation Links */}
            <div className="flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`
                    px-4 py-2 rounded-lg font-medium transition-all duration-300 flex items-center gap-2
                    ${isActive(item.path)
                      ? 'bg-[#F97316]/10 text-[#F97316]'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-[#1E3A5F]'
                    }
                  `}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              ))}
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-[#1E3A5F] to-blue-700 rounded-full flex items-center justify-center text-white font-semibold">
                  JD
                </div>
                <div className="hidden lg:block">
                  <p className="font-semibold text-[#1E3A5F]">Jean Dupont</p>
                  <p className="text-sm text-gray-500">Client</p>
                </div>
              </div>
              <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-600">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        <Outlet />
      </main>

      {/* Mobile Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 pb-safe">
        <div className="flex items-center justify-around h-16 px-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`
                flex flex-col items-center justify-center transition-all duration-300
                ${item.isMain
                  ? '-mt-6'
                  : 'flex-1'
                }
              `}
            >
              <div
                className={`
                  flex items-center justify-center rounded-2xl transition-all duration-300
                  ${item.isMain
                    ? 'w-14 h-14 bg-gradient-to-br from-[#F97316] to-orange-600 shadow-lg shadow-orange-500/30'
                    : isActive(item.path)
                    ? 'text-[#F97316]'
                    : 'text-gray-400'
                  }
                `}
              >
                <item.icon className={item.isMain ? 'w-7 h-7 text-white' : 'w-6 h-6'} />
              </div>
              <span
                className={`
                  text-xs mt-1 font-medium transition-colors
                  ${item.isMain
                    ? 'text-[#F97316]'
                    : isActive(item.path)
                    ? 'text-[#F97316]'
                    : 'text-gray-400'
                  }
                `}
              >
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
