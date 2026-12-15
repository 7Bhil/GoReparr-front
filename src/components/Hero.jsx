import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Wrench,
  Search,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Zap,
  BadgeCheck,
  ChevronDown,
  Scissors,
  Brush,
  Car,
  Tv,
  ShoppingBag,
  Check,
  LocateFixed,
  Loader2,
} from 'lucide-react'
import OptimizedImage from '@/components/ui/OptimizedImage'
import BrandMotifPattern from '@/components/ui/BrandMotifPattern'

export const HERO_IMAGE_SRC = '/images/services/batiment.webp'

const CATEGORIES = [
  {
    id: 'batiment',
    label: 'Bâtiment & Maintenance',
    subtitle: 'Électricité, plomberie, clim, maçonnerie',
    icon: Wrench,
  },
  {
    id: 'beaute',
    label: 'Mode, Beauté & Bien-être',
    subtitle: 'Coiffure, esthétique, couture, stylisme',
    icon: Scissors,
  },
  {
    id: 'entretien',
    label: 'Entretien & Confort',
    subtitle: 'Ménage, blanchisserie, lavage auto',
    icon: Brush,
  },
  {
    id: 'mecanique',
    label: 'Mécanique & Mobilité',
    subtitle: 'Mécanique auto/moto, remorquage',
    icon: Car,
  },
  {
    id: 'electronique',
    label: 'Électronique & Numérique',
    subtitle: 'Dépannage TV/PC, installation réseau',
    icon: Tv,
  },
  {
    id: 'courses',
    label: 'Courses & Livraison',
    subtitle: 'Médicaments, gaz, petites courses',
    icon: ShoppingBag,
  },
]

export default function Hero() {
  const [selectedCategory, setSelectedCategory] = useState('batiment')
  const [location, setLocation] = useState('Porto-Novo')
  const [isLocating, setIsLocating] = useState(false)
  const [locationHint, setLocationHint] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)
  const navigate = useNavigate()

  const QUICK_CITIES = ['Porto-Novo', 'Cotonou', 'Abomey-Calavi', 'Parakou']

  const handleDetectCity = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationHint('Saisissez votre ville ou quartier (ex: Cotonou, Haie Vive).')
      return
    }
    setIsLocating(true)
    setLocationHint('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          )
          const data = await res.json()
          const addr = data?.address || {}
          const detected = addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.state
          if (detected) {
            setLocation(detected)
            setLocationHint(`Position détectée : ${detected}`)
          }
        } catch {
          setLocationHint('Position GPS détectée. Vérifiez ou précisez votre quartier.')
        } finally {
          setIsLocating(false)
        }
      },
      () => {
        setIsLocating(false)
        setLocationHint('Sélectionnez une ville ci-dessous ou tapez votre quartier.')
      },
      { timeout: 8000, maximumAge: 60000 }
    )
  }

  const activeCategoryObj = CATEGORIES.find((c) => c.id === selectedCategory) || CATEGORIES[0]
  const ActiveIcon = activeCategoryObj.icon

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleQuickDispatch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    params.append('category', selectedCategory)
    if (location.trim()) {
      params.append('search', location.trim())
    }
    navigate(`/services?${params.toString()}`)
  }

  return (
    <section
      id="hero"
      className="relative w-full bg-[#0E3864] text-white min-h-[calc(100svh-74px)] flex flex-col justify-center border-b border-white/10 text-left overflow-x-clip font-sans"
    >
      {/* Subtle GoRéparr White Brand Motif */}
      <BrandMotifPattern variant="white" opacity={0.028} size="540px" mask="radial" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#082544]/35 via-transparent to-[#082544]/75"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column (7 cols): Content, Search Console, CTAs & Proofs */}
          <div className="lg:col-span-7 space-y-7 relative z-30">
            <div className="space-y-4">
              <h1 className="text-[2.45rem] sm:text-5xl lg:text-[3.6rem] font-black text-white tracking-[-0.035em] leading-[1.06] font-heading">
                Un problème ?
                <br />
                <span className="text-[#FD6D00]">Un artisan chez vous en 30 min.</span>
              </h1>

              <p className="text-[15px] sm:text-base lg:text-[17px] text-white/80 max-w-xl font-medium leading-relaxed">
                GoRéparr est le 1er réseau de services &amp; dépannages d&apos;urgence certifié au Bénin. Bâtiment, mécanique, ménage, beauté et conciergerie en un clic.
              </p>
            </div>

            {/* Crisp White Search & Quick Dispatch Console */}
            <form
              onSubmit={handleQuickDispatch}
              className="relative z-40 bg-white p-2 sm:p-2.5 rounded-2xl shadow-[0_24px_52px_-16px_rgba(6,27,51,0.55)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-2xl"
            >
              {/* Domain Dropdown */}
              <div className="relative flex-1 min-w-0 z-50" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="listbox"
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl transition-colors text-left ${
                    dropdownOpen
                      ? 'bg-[#EBF0F6] ring-2 ring-[#FD6D00]/30'
                      : 'bg-[#F3F6FA] hover:bg-[#EBF0F6]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#0E3864] text-white flex items-center justify-center shrink-0">
                      <ActiveIcon className="w-4 h-4 text-[#FD6D00]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0E3864] truncate font-heading">
                        {activeCategoryObj.label}
                      </p>
                      <p className="text-[11px] text-[#4A5D75] truncate font-medium">
                        {activeCategoryObj.subtitle}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#0E3864] shrink-0 transition-transform duration-200 ${
                      dropdownOpen ? 'rotate-180 text-[#FD6D00]' : ''
                    }`}
                  />
                </button>

                {dropdownOpen && (
                  <div
                    role="listbox"
                    className="absolute left-0 right-0 mt-2 bg-white border border-[#DCE4EE] rounded-2xl p-2 shadow-2xl z-50 space-y-1"
                  >
                    <div className="px-3 py-1.5 text-[11px] font-bold text-[#4A5D75] border-b border-[#EEF2F7] mb-1 flex items-center justify-between font-heading">
                      <span>Domaines d&apos;intervention</span>
                      <span className="text-[#FD6D00] tabular-nums">6 catégories</span>
                    </div>
                    {CATEGORIES.map((cat) => {
                      const Icon = cat.icon
                      const isSelected = cat.id === selectedCategory
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setSelectedCategory(cat.id)
                            setDropdownOpen(false)
                          }}
                          className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl transition-colors text-left ${
                            isSelected
                              ? 'bg-[#0E3864] text-white'
                              : 'text-[#0E2239] hover:bg-[#F3F6FA]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected ? 'bg-[#FD6D00] text-white' : 'bg-[#EBF0F6] text-[#0E3864]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold leading-tight font-heading truncate">
                                {cat.label}
                              </p>
                              <p
                                className={`text-[11px] truncate font-medium ${
                                  isSelected ? 'text-white/75' : 'text-[#4A5D75]'
                                }`}
                              >
                                {cat.subtitle}
                              </p>
                            </div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-[#FD6D00] shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Location Input */}
              <div className="group sm:w-56 flex items-center gap-2 px-3 py-3 bg-[#F3F6FA] rounded-xl border border-transparent focus-within:border-[#FD6D00] focus-within:bg-white transition-colors">
                <MapPin className="w-4 h-4 text-[#FD6D00] shrink-0 gp-anim-pin" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value)
                    setLocationHint('')
                  }}
                  placeholder="Ville ou quartier (ex: Porto-Novo)..."
                  aria-label="Votre quartier ou ville"
                  className="w-full min-w-0 bg-transparent text-[#0E2239] text-xs font-semibold placeholder-[#64768C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleDetectCity}
                  disabled={isLocating}
                  title="Détecter ma position"
                  aria-label="Détecter ma position"
                  className="p-1 rounded-lg text-[#0E3864] hover:text-[#FD6D00] hover:bg-[#EBF0F6] transition-colors shrink-0 disabled:opacity-50"
                >
                  {isLocating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LocateFixed className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="px-6 py-3.5 bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-xs sm:text-[13px] rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 font-heading shadow-sm"
              >
                <Search className="w-4 h-4" />
                <span>Commander</span>
              </button>
            </form>

            {/* Quick City Suggestions & Location Guidance */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/75">
              <span className="font-semibold text-white/65">Zone d&apos;intervention :</span>
              {QUICK_CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    setLocation(city)
                    setLocationHint('')
                  }}
                  className={`px-2.5 py-1 rounded-full font-bold transition-colors border ${
                    location.toLowerCase() === city.toLowerCase()
                      ? 'bg-[#FD6D00] text-white border-[#FD6D00]'
                      : 'bg-white/10 text-white/85 border-white/15 hover:bg-white/20'
                  }`}
                >
                  {city}
                </button>
              ))}
              {locationHint && <span className="text-amber-300 font-semibold">{locationHint}</span>}
            </div>

            {/* Primary & Secondary CTAs (Preserved from live online version) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
              <Link
                to="/services"
                className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-xs sm:text-[13px] shadow-md transition-colors font-heading"
              >
                <span>Voir les 6 domaines d&apos;intervention</span>
                <ArrowRight className="w-4 h-4 gp-anim-arrow" />
              </Link>
              <Link
                to="/artisans"
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-[13px] transition-colors font-heading"
              >
                Espace Artisan Pro
              </Link>
            </div>

            {/* Trust Proofs (Preserved from live online version) */}
            <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-semibold text-white/85">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Artisans 100% Vérifiés</span>
              </span>
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FD6D00] shrink-0" />
                <span>Intervention 7j/7</span>
              </span>
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Tarifs transparents &amp; devis</span>
              </span>
            </div>
          </div>

          {/* Right Column (5 cols): High-Definition Technician Photo + Crisp Architectural Frame & Artisan Card */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Crisp Architectural Orange Offset Frame */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-3 -left-3 w-full h-full rounded-3xl border-2 border-[#FD6D00]/75 bg-[#082544]"
              />

              <div className="relative rounded-3xl overflow-hidden shadow-[0_28px_64px_-20px_rgba(4,16,32,0.7)] border border-white/15 bg-[#082544] group">
                <OptimizedImage
                  src={HERO_IMAGE_SRC}
                  alt="Technicien professionnel GoRéparr"
                  priority={true}
                  className="w-full h-[390px] sm:h-[440px] lg:h-[490px] object-cover object-center group-hover:scale-[1.03] transition-transform duration-700 ease-out"
                  fallbackTitle="Bienvenue sur GoRéparr"
                  fallbackSubtitle="Le 1er réseau de dépannage & artisans certifiés au Bénin"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#082544]/75 via-transparent to-transparent pointer-events-none"
                />

                {/* Top-Right Express Dispatch Badge */}
                <div className="absolute top-4 right-4 bg-[#082544]/95 border border-white/20 px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-2 text-xs font-extrabold text-white font-heading tabular-nums">
                  <Zap className="w-4 h-4 text-[#FD6D00] gp-anim-zap" />
                  <span>Arrivée &lt; 30 min</span>
                </div>

                {/* Bottom Crisp White Artisan Info Card (Preserves exact online artisan info) */}
                <div className="absolute bottom-4 left-4 right-4 bg-white text-[#0E2239] p-4 rounded-2xl border-l-[5px] border-[#FD6D00] shadow-xl space-y-3 text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#0E3864] text-white flex items-center justify-center shrink-0">
                      <Wrench className="w-5 h-5 text-[#FD6D00] gp-anim-wrench" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#0E3864] flex items-center gap-1.5 font-heading truncate">
                        <span>Koffi A. Marius</span>
                        <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      </p>
                      <p className="text-[11px] text-[#4A5D75] font-semibold truncate">
                        Bâtiment &amp; Maintenance • Arrivée ~15 min
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold pt-2.5 border-t border-[#E6ECF3]">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/80">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Garantie 30 jours</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#0E3864]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FD6D00]" />
                      <span>100% Satisfait</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
