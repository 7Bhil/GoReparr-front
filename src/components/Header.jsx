import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  Wrench, 
  Search, 
  User, 
  Menu, 
  X, 
  Home, 
  Layers, 
  Navigation, 
  ShoppingBag
} from 'lucide-react'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/services?search=${encodeURIComponent(searchQuery)}`)
    }
  }

  const mobileNavItems = [
    { label: 'Accueil', path: '/', icon: Home },
    { label: 'Services', path: '/services', icon: Layers },
    { label: 'Suivi', path: '/tracking', icon: Navigation },
    { label: 'Compte', path: '/dashboard', icon: User }
  ]

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b border-slate-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 gap-4">
            
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 shrink-0 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/30 group-hover:scale-105 transition-transform">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <span className="text-2xl font-extrabold tracking-tight text-white">
                Go<span className="text-orange-500">Réparr</span>
              </span>
            </Link>

            {/* Search Bar (Middle Header) */}
            <form onSubmit={handleSearch} className="hidden md:flex items-center relative flex-1 max-w-md mx-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un service..."
                className="w-full pl-4 pr-10 py-2.5 bg-slate-800/80 border border-slate-700 text-white rounded-xl text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-all"
              />
              <button type="submit" className="absolute right-3 text-slate-400 hover:text-orange-400 transition-colors">
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Navigation Links */}
            <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-slate-200">
              <Link to="/" className="hover:text-orange-400 transition-colors">Accueil</Link>
              <Link to="/services" className="hover:text-orange-400 transition-colors">Services</Link>
              <Link to="/dashboard/become-artisan" className="hover:text-orange-400 transition-colors">Devenir partenaire</Link>
              <Link to="/admin" className="hover:text-orange-400 transition-colors">Admin</Link>
            </nav>

            {/* Right Action: Mon compte / Dashboard */}
            <div className="hidden sm:flex items-center gap-3">
              <Link to="/dashboard">
                <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-all">
                  <User className="w-4 h-4 text-orange-400" />
                  <span>Mon compte</span>
                </button>
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              className="lg:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>

          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0F172A] border-t border-slate-800 px-4 py-6 space-y-4 animate-in fade-in slide-in-from-top-2">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un service..."
                className="w-full pl-4 pr-10 py-2.5 bg-slate-800 border border-slate-700 text-white rounded-xl text-sm"
              />
              <button type="submit" className="absolute right-3 top-3 text-slate-400">
                <Search className="w-4 h-4" />
              </button>
            </form>

            <nav className="flex flex-col space-y-3 font-medium text-sm text-slate-200">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="hover:text-orange-400 py-1">Accueil</Link>
              <Link to="/services" onClick={() => setMobileMenuOpen(false)} className="hover:text-orange-400 py-1">Services</Link>
              <Link to="/tracking" onClick={() => setMobileMenuOpen(false)} className="hover:text-orange-400 py-1">Suivi de commande</Link>
              <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="hover:text-orange-400 py-1">Admin Dashboard</Link>
              <Link to="/dashboard/become-artisan" onClick={() => setMobileMenuOpen(false)} className="hover:text-orange-400 py-1">Devenir partenaire</Link>
            </nav>

            <div className="pt-2 border-t border-slate-800 flex gap-2">
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="w-full">
                <button className="w-full py-3 rounded-xl bg-orange-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow">
                  <User className="w-4 h-4" />
                  Mon compte
                </button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Smartphone Fixed Bottom Action Nav Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0F172A]/95 border-t border-slate-800 backdrop-blur-xl py-2 px-3 flex items-center justify-around shadow-2xl">
        {mobileNavItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
                isActive 
                  ? 'text-orange-500 font-extrabold bg-orange-500/10' 
                  : 'text-slate-400 hover:text-white font-semibold'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-orange-500' : 'text-slate-400'}`} />
              <span className="text-[10px]">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
