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
  Check
} from 'lucide-react'
import OptimizedImage from '@/components/ui/OptimizedImage'

export const HERO_IMAGE_SRC = 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=60'

export default function Hero() {
  const [selectedCategory, setSelectedCategory] = useState('batiment')
  const [location, setLocation] = useState('Porto-Novo')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)
  const navigate = useNavigate()

  const categories = [
    { 
      id: 'batiment', 
      label: 'Bâtiment & Maintenance', 
      subtitle: 'Électricité, plomberie, clim, maçonnerie', 
      icon: Wrench 
    },
    { 
      id: 'beaute', 
      label: 'Mode, Beauté & Bien-être', 
      subtitle: 'Coiffure, esthétique, couture, stylisme', 
      icon: Scissors 
    },
    { 
      id: 'entretien', 
      label: 'Entretien & Confort', 
      subtitle: 'Ménage, blanchisserie, lavage auto', 
      icon: Brush 
    },
    { 
      id: 'mecanique', 
      label: 'Mécanique & Mobilité', 
      subtitle: 'Mécanique auto/moto, remorquage', 
      icon: Car 
    },
    { 
      id: 'electronique', 
      label: 'Électronique & Numérique', 
      subtitle: 'Dépannage TV/PC, installation réseau', 
      icon: Tv 
    },
    { 
      id: 'courses', 
      label: 'Courses & Livraison', 
      subtitle: 'Médicaments, gaz, petites courses', 
      icon: ShoppingBag 
    },
  ]

  const activeCategoryObj = categories.find(c => c.id === selectedCategory) || categories[0]
  const ActiveIcon = activeCategoryObj.icon

  // Close dropdown on outside click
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
    navigate(`/services?category=${selectedCategory}&location=${encodeURIComponent(location)}`)
  }

  return (
    <section id="hero" className="relative bg-[#0E3864] text-white min-h-[calc(100vh-80px)] flex flex-col justify-center py-12 lg:py-16 border-b border-slate-700/60 text-left overflow-visible z-10 font-sans">
      
      {/* Glow Ambient Lights & Subtle Grid (Clipped background only) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#FD6D00]/15 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-amber-500/10 rounded-full blur-[120px]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:28px_28px] opacity-25"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          
          {/* Left Column (7 cols): Content & Search Console */}
          <div className="lg:col-span-7 space-y-7 relative z-30">

            {/* Headline */}
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1] font-heading">
                Un problème ? <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FD6D00] via-amber-400 to-[#FD6D00]">
                  Un artisan chez vous en 20 min.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-200 max-w-xl font-normal leading-relaxed">
                GoRéparr est le 1er réseau de services & dépannages d'urgence certifié au Bénin. Bâtiment, mécanique, ménage, beauté et conciergerie en un clic.
              </p>
            </div>

            {/* Premium Glassmorphic Search Console */}
            <form 
              onSubmit={handleQuickDispatch}
              className="bg-[#0A294A]/90 border border-slate-600/80 p-3 sm:p-3.5 rounded-2xl sm:rounded-3xl shadow-2xl shadow-black/50 backdrop-blur-2xl flex flex-col sm:flex-row items-center gap-3 max-w-2xl relative z-40"
            >
              {/* Custom Glassmorphic Service Selection Dropdown */}
              <div className="flex-1 w-full relative z-50" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 bg-white/10 hover:bg-white/15 border transition-all cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-[#FD6D00]/40 rounded-xl sm:rounded-2xl ${
                    dropdownOpen ? 'border-[#FD6D00] shadow-lg shadow-[#FD6D00]/10' : 'border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FD6D00] to-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                      <ActiveIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-white truncate font-heading">{activeCategoryObj.label}</p>
                      <p className="text-[11px] text-slate-200 truncate font-medium">{activeCategoryObj.subtitle}</p>
                    </div>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-[#FD6D00] shrink-0 transition-transform duration-200 ${dropdownOpen ? 'rotate-180 text-amber-400' : ''}`} />
                </button>

                {/* Floating Dropdown Panel */}
                {dropdownOpen && (
                  <div className="absolute left-0 right-0 mt-2 bg-[#0E3864] border border-slate-600 rounded-2xl p-2.5 shadow-2xl shadow-black z-[999] animate-in fade-in slide-in-from-top-2 duration-150 space-y-1 ring-1 ring-white/10">
                    <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FD6D00] border-b border-slate-700/80 mb-1 flex items-center justify-between font-heading">
                      <span>Domaines d'intervention</span>
                      <span className="text-slate-300 text-[9px] font-mono">6 catégories</span>
                    </div>
                    {categories.map((cat) => {
                      const Icon = cat.icon
                      const isSelected = cat.id === selectedCategory
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.id)
                            setDropdownOpen(false)
                          }}
                          className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl transition-all text-left ${
                            isSelected 
                              ? 'bg-[#FD6D00]/20 text-white border border-[#FD6D00]/50 font-extrabold' 
                              : 'text-slate-200 hover:bg-white/10 hover:text-white border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-gradient-to-br from-[#FD6D00] to-amber-500 text-white shadow-sm' : 'bg-white/10 text-slate-300 border border-white/10'
                            }`}>
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold leading-tight font-heading">{cat.label}</p>
                              <p className="text-[10px] text-slate-300 truncate font-medium">{cat.subtitle}</p>
                            </div>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Location Input */}
              <div className="flex-1 w-full flex items-center gap-3 px-4 py-3 bg-white/10 border border-white/20 rounded-xl sm:rounded-2xl">
                <MapPin className="w-4 h-4 text-[#FD6D00] shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Quartier (ex: Haie Vive)..."
                  className="w-full bg-transparent text-white text-xs font-semibold placeholder-slate-300 focus:outline-none"
                />
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-3.5 bg-[#FD6D00] hover:bg-[#E06000] text-white font-black text-xs rounded-xl sm:rounded-2xl shadow-xl shadow-[#FD6D00]/30 transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2 shrink-0 font-heading"
              >
                <Search className="w-4 h-4" />
                <span>Commander</span>
              </button>
            </form>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
              <Link to="/services" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-bold text-xs shadow-lg shadow-[#FD6D00]/25 transition-all flex items-center justify-center gap-2 font-heading">
                  <span>Voir les 6 domaines d'intervention</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
              <Link to="/artisans" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 text-white font-bold text-xs transition-colors">
                  Espace Artisan Pro
                </button>
              </Link>
            </div>

            {/* Pure SVG Icon Proofs */}
            <div className="pt-4 border-t border-slate-700/60 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Artisans 100% Vérifiés
              </span>
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FD6D00]" /> Intervention 7j/7
              </span>
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" /> Prix Fixés à l'avance
              </span>
            </div>

          </div>

          {/* Right Column (5 cols): High Definition Photography Banner */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-700/80 bg-slate-900 group">
              
              {/* Optimized Image with Priority Loading for Hero */}
              <OptimizedImage 
                src={HERO_IMAGE_SRC} 
                alt="Technicien professionnel GoRéparr"
                priority={true}
                className="w-full h-[420px] lg:h-[480px] object-cover object-center group-hover:scale-105 transition-transform duration-700 opacity-90"
                fallbackTitle="Bienvenue sur GoRéparr"
                fallbackSubtitle="Le 1er réseau de dépannage & artisans certifiés au Bénin"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent pointer-events-none"></div>

              {/* Floating Top Badge: Express Dispatch */}
              <div className="absolute top-5 right-5 bg-slate-900/90 backdrop-blur-xl px-3.5 py-2 rounded-xl border border-slate-700/80 shadow-xl flex items-center gap-2 text-xs font-bold text-white">
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400/20" />
                <span>Arrivée &lt; 20 min</span>
              </div>

              {/* Floating Glassmorphic Artisan Info Overlay */}
              <div className="absolute bottom-6 left-6 right-6 bg-slate-900/95 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-700/90 shadow-2xl space-y-3 text-left">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-orange-500 text-white font-extrabold flex items-center justify-center shadow-md shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-white flex items-center gap-1.5">
                        Koffi A. Marius <BadgeCheck className="w-4 h-4 text-emerald-400" />
                      </p>
                      <p className="text-[11px] text-slate-400 font-medium">Bâtiment & Maintenance • Arrivée ~15 min</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-slate-300 pt-2.5 border-t border-slate-800">
                  <span className="flex items-center gap-1.5 text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                    <ShieldCheck className="w-3.5 h-3.5" /> Garantie 30 jours
                  </span>
                  <span className="flex items-center gap-1 text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> 100% Satisfait
                  </span>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
