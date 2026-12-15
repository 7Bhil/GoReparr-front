import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { 
  Wrench, 
  Search, 
  User, 
  Menu, 
  X,
  Smartphone,
  Download
} from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import logoImg from '@/assets/logo9.png'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [canInstall, setCanInstall] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [showIosInstructions, setShowIosInstructions] = useState(false)
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()

  // Detect PWA installability & environment
  useEffect(() => {
    // If running in standalone mode, already installed
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
      setIsStandalone(true)
      setCanInstall(false)
      return
    }
    const handleBeforeInstall = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setCanInstall(true)
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
  }, [])

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        setCanInstall(false)
      }
      setDeferredPrompt(null)
      return
    }

    // Direct profile download for iOS or browser without native prompt
    const userAgent = window.navigator.userAgent.toLowerCase()
    const isIos = /iphone|ipad|ipod/.test(userAgent)
    if (isIos) {
      // Trigger direct download of the Apple WebClip profile
      window.location.href = '/goreparr.mobileconfig'
    } else {
      alert("Pour installer l'application : ouvrez le menu de votre navigateur (les 3 points) puis sélectionnez « Ajouter à l'écran d'accueil » ou « Installer l'application ».")
    }
  }

  // Target destination based on user authentication and role
  const accountLink = !isAuthenticated 
    ? '/login' 
    : user?.role === 'admin'
      ? '/go'
      : user?.role === 'moderator'
        ? '/moderation'
        : user?.role === 'support'
          ? '/service-client'
          : user?.role === 'finance'
            ? '/direction-financiere'
            : user?.role === 'artisan'  
              ? '/artisan-dashboard' 
              : '/dashboard'

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      setMobileMenuOpen(false)
      navigate(`/services?search=${encodeURIComponent(searchQuery)}`)
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-[#0E3864] text-white border-b border-slate-700/60 shadow-lg w-full">
      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex items-center justify-between h-20 sm:h-22 gap-6 lg:gap-10 xl:gap-14">
          
          {/* Logo (Image-only, enlarged for maximum brand visibility) */}
          <Link to="/" className="flex items-center shrink-0 group py-1">
            <img src={logoImg} alt="GoRéparr Logo" className="h-12 sm:h-14 md:h-16 w-auto object-contain group-hover:scale-105 transition-transform duration-300" />
          </Link>

          {/* Search Bar (Middle Header with generous max-width & spacing) */}
          <form onSubmit={handleSearch} className="hidden md:flex items-center relative flex-1 max-w-md lg:max-w-lg mx-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un service ou artisan..."
              className="w-full pl-5 pr-12 py-3 bg-white/10 border border-white/20 text-white rounded-2xl text-xs sm:text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FD6D00] focus:border-[#FD6D00] transition-all shadow-inner"
            />
            <button type="submit" className="absolute right-4 text-slate-300 hover:text-[#FD6D00] transition-colors p-1">
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Navigation Links with Generous Spacing on Desktop */}
          <nav className="hidden lg:flex items-center gap-8 xl:gap-12 text-sm font-extrabold text-slate-100 tracking-wide font-sans">
            <Link to="/" className="hover:text-[#FD6D00] transition-colors py-2">Accueil</Link>
            <Link to="/services" className="hover:text-[#FD6D00] transition-colors py-2">Services</Link>
            <Link to="/annuaire" className="hover:text-[#FD6D00] transition-colors py-2">Annuaire</Link>
            <Link to="/entreprises" className="hover:text-[#FD6D00] transition-colors py-2">Offres B2B</Link>
            <Link to="/blog" className="hover:text-[#FD6D00] transition-colors py-2">Blog</Link>
            <Link to="/dashboard/become-artisan" className="hover:text-[#FD6D00] transition-colors py-2">Devenir partenaire</Link>
          </nav>

          {/* Right Action: Mon compte / Dashboard + PWA Install */}
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            {canInstall && (
              <button
                onClick={handleInstallPWA}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer"
                title="Installer l'application GoRéparr"
              >
                <Smartphone className="w-4 h-4 text-[#FD6D00]" />
                <span>Installer l'app</span>
              </button>
            )}
            <Link to={accountLink}>
              <button className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white text-xs font-black transition-all shadow-md">
                <User className="w-4 h-4 text-white" />
                <span>{isAuthenticated ? 'Mon espace' : 'Mon compte'}</span>
              </button>
            </Link>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            className="lg:hidden p-2.5 rounded-2xl text-slate-200 hover:text-white hover:bg-white/10 transition-colors border border-transparent hover:border-white/20"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Ouvrir le menu mobile"
          >
            <Menu className="w-6 h-6" />
          </button>

        </div>
      </div>

      {/* Progressive Mobile Slide-over Sidebar Drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden transition-all duration-500 ${
        mobileMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}>
        {/* Dark Backdrop Overlay (Progressive Fade) */}
        <div 
          className={`fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity duration-500 ease-out ${
            mobileMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setMobileMenuOpen(false)}
        />

        {/* Progressive Sliding Sidebar Panel (Smooth 500ms Glide) */}
        <aside className={`fixed top-0 right-0 bottom-0 w-[310px] max-w-[85vw] bg-[#0E3864] border-l border-slate-700/60 shadow-2xl p-6 flex flex-col justify-between z-50 text-left transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}>
          <div className="space-y-7">
            {/* Sidebar Header with Logo & Close Button */}
            <div className="flex items-center justify-between pb-5 border-b border-slate-700/60">
              <img src={logoImg} alt="GoRéparr Logo" className="h-12 w-auto object-contain" />
              <button 
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Fermer le menu"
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
                className="w-full pl-4 pr-10 py-3 bg-white/10 border border-white/20 text-white rounded-2xl text-xs placeholder-slate-300 focus:outline-none focus:border-[#FD6D00]"
              />
              <button type="submit" className="absolute right-3.5 top-3 text-slate-300">
                <Search className="w-4 h-4" />
              </button>
            </form>

            {/* Progressive Sidebar Navigation Items */}
            <nav className="flex flex-col space-y-2 font-sans">
              <Link 
                to="/" 
                onClick={() => setMobileMenuOpen(false)} 
                className="px-4 py-3.5 rounded-2xl text-sm font-extrabold text-slate-100 hover:bg-white/10 hover:text-[#FD6D00] transition-all flex items-center justify-between"
              >
                <span>Accueil</span>
                <span className="text-slate-400 text-xs">→</span>
              </Link>
              <Link 
                to="/services" 
                onClick={() => setMobileMenuOpen(false)} 
                className="px-4 py-3.5 rounded-2xl text-sm font-extrabold text-slate-100 hover:bg-white/10 hover:text-[#FD6D00] transition-all flex items-center justify-between"
              >
                <span>Services</span>
                <span className="text-slate-400 text-xs">→</span>
              </Link>
              <Link 
                to="/annuaire" 
                onClick={() => setMobileMenuOpen(false)} 
                className="px-4 py-3.5 rounded-2xl text-sm font-extrabold text-slate-100 hover:bg-white/10 hover:text-[#FD6D00] transition-all flex items-center justify-between"
              >
                <span>Annuaire Artisans</span>
                <span className="text-slate-400 text-xs">→</span>
              </Link>
              <Link 
                to="/dashboard/become-artisan" 
                onClick={() => setMobileMenuOpen(false)} 
                className="px-4 py-3.5 rounded-2xl text-sm font-extrabold text-slate-100 hover:bg-white/10 hover:text-[#FD6D00] transition-all flex items-center justify-between"
              >
                <span>Devenir partenaire</span>
                <span className="text-slate-400 text-xs">→</span>
              </Link>
            </nav>
          </div>

          {/* Bottom Actions */}
          <div className="pt-5 border-t border-slate-700/60 space-y-3">
            {!isStandalone && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false)
                  handleInstallPWA()
                }}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-white font-bold text-xs flex items-center justify-between border border-amber-500/40 shadow-md transition-all active:scale-[0.99] cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#FD6D00] flex items-center justify-center text-white shrink-0 shadow-sm">
                    <Download className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="block font-black text-xs text-white">Télécharger l'app</span>
                    <span className="block text-[10px] text-slate-300 font-medium">Accès rapide sur smartphone</span>
                  </div>
                </div>
                <span className="text-[10px] bg-[#FD6D00] text-white px-2 py-0.5 rounded-full font-bold shadow-sm">PWA</span>
              </button>
            )}
            <Link to={accountLink} onClick={() => setMobileMenuOpen(false)} className="w-full block">
              <button className="w-full py-3.5 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all">
                <User className="w-4 h-4" />
                <span>{isAuthenticated ? 'Mon espace client' : 'Se connecter'}</span>
              </button>
            </Link>
            <p className="text-[11px] text-slate-300 text-center font-medium">
              1er Réseau d'Artisans Certifiés au Bénin
            </p>
          </div>
        </aside>
      </div>

      {/* Modal d'instructions d'installation iOS */}
      {showIosInstructions && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-[#0E3864] border border-slate-700 rounded-3xl p-6 max-w-sm w-full text-white shadow-2xl text-left relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowIosInstructions(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl bg-white/5"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-[#FD6D00]/20 text-[#FD6D00] flex items-center justify-center mb-4 border border-[#FD6D00]/30">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold font-heading mb-2">Installer sur votre iPhone</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Pour ajouter GoRéparr sur votre écran d'accueil sans passer par l'App Store :
            </p>
            <ol className="text-xs text-slate-200 space-y-2.5 mb-6 list-decimal list-inside bg-white/5 p-4 rounded-2xl border border-white/10">
              <li>Appuyez sur l'icône <strong className="text-white">Partager</strong> en bas de Safari.</li>
              <li>Faites défiler et sélectionnez <strong className="text-[#FD6D00]">« Sur l'écran d'accueil »</strong>.</li>
              <li>Appuyez sur <strong className="text-white">Ajouter</strong> en haut à droite.</li>
            </ol>
            <button
              onClick={() => setShowIosInstructions(false)}
              className="w-full py-3 bg-[#FD6D00] hover:bg-[#E06000] text-white font-bold text-xs rounded-xl shadow-md transition-all"
            >
              J'ai compris
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
