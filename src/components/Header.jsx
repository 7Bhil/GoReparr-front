import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Search,
  User,
  Menu,
  X,
  Smartphone,
  ArrowRight,
  Phone,
  MessageCircle,
} from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { getDefaultRouteForUser, hasCapability, CAPABILITIES } from '@/auth/permissions'
import { siteConfig } from '@/config/siteConfig'
import BrandMotifPattern from '@/components/ui/BrandMotifPattern'
import logoWhite from '@/assets/logo9.png'

const NAV_LINKS = [
  { to: '/', label: 'Accueil', match: (p) => p === '/' },
  { to: '/services', label: 'Prestations & Tarifs', match: (p) => p.startsWith('/services') },
  { to: '/annuaire', label: 'Annuaire', match: (p) => p.startsWith('/annuaire') || p.startsWith('/artisan/') },
  { to: '/diaspora', label: 'Diaspora', match: (p) => p.startsWith('/diaspora') },
  { to: '/entreprises', label: 'Entreprises', match: (p) => p.startsWith('/entreprises') || p.startsWith('/b2b') },
  { to: '/grossiste', label: 'Grossistes', match: (p) => p.startsWith('/grossiste') },
  { to: '/blog', label: 'Blog', match: (p) => p.startsWith('/blog') },
  { to: '/dashboard/become-artisan', label: 'Devenir artisan', match: (p) => p.startsWith('/dashboard/become-artisan') },
]

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [canInstall, setCanInstall] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user, isAuthenticated } = useAuth()
  const visibleNavLinks = NAV_LINKS.filter(
    (item) => item.to !== '/grossiste' || (isAuthenticated && hasCapability(user, CAPABILITIES.PORTAL_WHOLESALER))
  )

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!mobileMenuOpen && !searchOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false)
        setSearchOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen, searchOpen])

  useEffect(() => {
    const isStandalone = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches
    if (isStandalone || window.navigator.standalone === true) {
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
      if (outcome === 'accepted') setCanInstall(false)
      setDeferredPrompt(null)
      return
    }
    const isIos = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase())
    if (isIos) {
      window.location.href = '/goreparr.mobileconfig'
    } else {
      alert("Ouvrez le menu de votre navigateur puis sélectionnez « Installer l'application ».")
    }
  }

  const accountLink = isAuthenticated ? getDefaultRouteForUser(user) : '/login'

  const handleSearch = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      setMobileMenuOpen(false)
      setSearchOpen(false)
      navigate(`/services?search=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-[100] w-full bg-[#0E3864] border-b transition-shadow duration-200 ${
          scrolled
            ? 'border-white/15 shadow-[0_8px_28px_-10px_rgba(6,27,51,0.5)]'
            : 'border-white/10'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[74px] gap-4">
            {/* Official GoRéparr Logo on Navy */}
            <Link to="/" className="flex items-center shrink-0 group py-1" aria-label="GoRéparr Accueil">
              <img
                src={logoWhite}
                alt="GoRéparr"
                className="h-11 sm:h-12 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
              />
            </Link>

            {/* Centered Clean Navigation */}
            <nav aria-label="Navigation principale" className="hidden lg:flex items-center gap-7 xl:gap-8">
              {visibleNavLinks.map((item) => {
                const active = item.match(pathname)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`relative py-2 text-[13.5px] font-bold transition-colors font-heading ${
                      active ? 'text-white' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="absolute left-0 right-0 -bottom-[1px] h-[2.5px] rounded-full bg-[#FD6D00]" />
                    )}
                  </Link>
                )
              })}
            </nav>

            {/* Right Actions */}
            <div className="hidden lg:flex items-center gap-2.5 shrink-0">
              {searchOpen ? (
                <form onSubmit={handleSearch} className="relative flex items-center">
                  <Search className="w-4 h-4 text-white/60 absolute left-3" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Plombier, clim, vidange..."
                    aria-label="Rechercher un service"
                    className="w-56 pl-9 pr-8 py-2 rounded-full bg-[#082544] border border-white/20 text-xs font-semibold text-white placeholder-white/55 focus:outline-none focus:border-[#FD6D00]"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Fermer la recherche"
                    className="absolute right-2.5 text-white/60 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Rechercher un service"
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors border border-white/10"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}

              {canInstall && (
                <button
                  type="button"
                  onClick={handleInstallPWA}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
                  title="Installer l'application GoRéparr"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#FD6D00]" />
                  <span>App</span>
                </button>
              )}

              <Link
                to={accountLink}
                className="px-4 py-2 rounded-full text-xs font-extrabold text-white/90 hover:text-white hover:bg-white/10 transition-colors font-heading"
              >
                {isAuthenticated ? 'Mon espace' : 'Connexion'}
              </Link>

              <a
                href={siteConfig.contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors font-heading"
                aria-label="Commander via WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>

              <Link
                to="/services"
                className="group inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FD6D00] hover:bg-[#DF5E00] text-white text-xs font-extrabold tracking-wide transition-colors shadow-sm font-heading"
              >
                <span>Commander</span>
                <ArrowRight className="w-3.5 h-3.5 gp-anim-arrow" />
              </Link>
            </div>

            {/* Mobile Controls */}
            <div className="flex lg:hidden items-center gap-2">
              <Link
                to={accountLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FD6D00] text-white text-xs font-extrabold font-heading"
              >
                <User className="w-3.5 h-3.5" />
                <span>{isAuthenticated ? 'Espace' : 'Compte'}</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Ouvrir le menu mobile"
                aria-expanded={mobileMenuOpen}
                className="w-10 h-10 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition-colors border border-white/15"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Fixed Header Spacer */}
      <div className="h-[74px] shrink-0" aria-hidden="true" />

      {/* Mobile Drawer — mounted only when open so zero off-screen DOM exists */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[110] lg:hidden overflow-hidden">
          <div
            className="fixed inset-0 bg-[#061B33]/70"
            onClick={() => setMobileMenuOpen(false)}
          />

          <aside
            aria-label="Menu mobile"
            className="fixed top-0 right-0 bottom-0 w-[310px] max-w-[86vw] bg-[#F3F6FA] text-[#0E2239] shadow-2xl flex flex-col justify-between z-[111]"
          >
          <div>
            <div className="relative bg-[#0E3864] px-5 py-5 flex items-center justify-between overflow-hidden border-b-4 border-[#FD6D00]">
              <BrandMotifPattern variant="white" opacity={0.03} size="300px" />
              <Link to="/" onClick={() => setMobileMenuOpen(false)} className="relative z-10">
                <img src={logoWhite} alt="GoRéparr" className="h-9 w-auto object-contain" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="relative z-10 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSearch} className="p-4 border-b border-[#DCE3EC] bg-white">
              <div className="relative">
                <Search className="w-4 h-4 text-[#64768C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un service..."
                  className="w-full pl-10 pr-3 py-2.5 bg-[#F3F6FA] border border-[#DCE3EC] rounded-xl text-xs font-semibold text-[#0E2239] placeholder-[#64768C] focus:outline-none focus:border-[#FD6D00]"
                />
              </div>
            </form>

            <nav className="py-2">
              {visibleNavLinks.map((item) => {
                const active = item.match(pathname)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`group flex items-center justify-between px-6 py-3.5 text-sm font-bold border-l-[3px] transition-colors font-heading ${
                      active
                        ? 'border-[#FD6D00] bg-[#0E3864]/[0.07] text-[#0E3864]'
                        : 'border-transparent text-[#4A5D75] hover:bg-white hover:text-[#0E3864]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className={`w-4 h-4 gp-anim-arrow ${active ? 'text-[#FD6D00]' : 'text-[#94A3B8]'}`} />
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="p-5 bg-white border-t border-[#DCE3EC] space-y-3">
            {canInstall && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  handleInstallPWA()
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F3F6FA] border border-[#DCE3EC] text-[#0E3864] font-bold text-xs"
              >
                <Smartphone className="w-4 h-4 text-[#FD6D00]" />
                <span>Installer l&apos;application</span>
              </button>
            )}

            <Link
              to="/services"
              onClick={() => setMobileMenuOpen(false)}
              className="group w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-xs font-heading"
            >
              <span>Commander un artisan</span>
              <ArrowRight className="w-4 h-4 gp-anim-arrow" />
            </Link>

            <a
              href={`tel:${siteConfig.contact.rawPhone}`}
              className="group flex items-center justify-center gap-1.5 text-xs font-bold text-[#0E3864] pt-1 tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#FD6D00] gp-anim-phone" />
              <span>{siteConfig.contact.phone}</span>
            </a>
          </div>
        </aside>
      </div>
      )}
    </>
  )
}
