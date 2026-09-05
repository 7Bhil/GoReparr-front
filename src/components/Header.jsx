import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { 
  Wrench, 
  Search, 
  User, 
  Menu, 
  X 
} from 'lucide-react'

import logoImg from '@/assets/logo sans bg.png'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      setMobileMenuOpen(false)
      navigate(`/services?search=${encodeURIComponent(searchQuery)}`)
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b border-slate-800 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-4">
          
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <img src={logoImg} alt="GoRéparr Logo" className="h-9 sm:h-10 w-auto object-contain group-hover:scale-105 transition-transform" />
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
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
              className="w-full pl-4 pr-10 py-2 bg-slate-800/80 border border-slate-700 text-white rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500 transition-all"
            />
            <button type="submit" className="absolute right-3 text-slate-400 hover:text-orange-400 transition-colors">
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-bold text-slate-200 uppercase tracking-wider">
            <Link to="/" className="hover:text-orange-400 transition-colors">Accueil</Link>
            <Link to="/services" className="hover:text-orange-400 transition-colors">Services</Link>
            <Link to="/dashboard/become-artisan" className="hover:text-orange-400 transition-colors">Devenir partenaire</Link>
          </nav>

          {/* Right Action: Mon compte / Dashboard */}
          <div className="hidden sm:flex items-center gap-3">
            <Link to="/dashboard">
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition-all shadow-xs">
                <User className="w-4 h-4 text-orange-400" />
                <span>Mon compte</span>
              </button>
            </Link>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            className="lg:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Ouvrir le menu mobile"
          >
            <Menu className="w-6 h-6" />
          </button>

        </div>
      </div>

      {/* Mobile Slide-over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Dark Backdrop Overlay */}
          <div 
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Sliding Sidebar Panel */}
          <aside className="fixed top-0 right-0 bottom-0 w-[300px] max-w-[85vw] bg-[#0F172A] border-l border-slate-800 shadow-2xl p-6 flex flex-col justify-between z-50 text-left animate-in slide-in-from-right duration-300">
            <div className="space-y-6">
              {/* Sidebar Header with Logo & Close Button */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <img src={logoImg} alt="GoRéparr Logo" className="h-8 w-auto object-contain" />
                  <span className="text-lg font-extrabold text-white">
                    Go<span className="text-orange-500">Réparr</span>
                  </span>
                </div>
                <button 
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mobile Search Input */}
              <form onSubmit={handleSearch} className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un service..."
                  className="w-full pl-4 pr-10 py-2.5 bg-slate-800 border border-slate-700 text-white rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:border-orange-500"
                />
                <button type="submit" className="absolute right-3 top-2.5 text-slate-400">
                  <Search className="w-4 h-4" />
                </button>
              </form>

              {/* Sidebar Navigation Items */}
              <nav className="flex flex-col space-y-2">
                <Link 
                  to="/" 
                  onClick={() => setMobileMenuOpen(false)} 
                  className="px-4 py-3 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800 hover:text-orange-400 transition-all"
                >
                  Accueil
                </Link>
                <Link 
                  to="/services" 
                  onClick={() => setMobileMenuOpen(false)} 
                  className="px-4 py-3 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800 hover:text-orange-400 transition-all"
                >
                  Services
                </Link>
                <Link 
                  to="/dashboard/become-artisan" 
                  onClick={() => setMobileMenuOpen(false)} 
                  className="px-4 py-3 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800 hover:text-orange-400 transition-all"
                >
                  Devenir partenaire
                </Link>
              </nav>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="w-full block">
                <button className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all">
                  <User className="w-4 h-4" />
                  Mon espace client
                </button>
              </Link>
              <p className="text-[11px] text-slate-400 text-center font-medium">
                Dépannage & Artisans Certifiés au Bénin
              </p>
            </div>
          </aside>
        </div>
      )}
    </header>
  )
}
