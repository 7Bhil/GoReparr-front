import { useState } from 'react'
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
  BadgeCheck
} from 'lucide-react'

export default function Hero() {
  const [selectedCategory, setSelectedCategory] = useState('batiment')
  const [location, setLocation] = useState('Porto-Novo')
  const navigate = useNavigate()

  const handleQuickDispatch = (e) => {
    e.preventDefault()
    navigate(`/services?category=${selectedCategory}&location=${encodeURIComponent(location)}`)
  }

  return (
    <section className="relative bg-[#0F172A] text-white min-h-[calc(100vh-80px)] flex flex-col justify-center py-12 lg:py-16 overflow-hidden border-b border-slate-800 text-left">
      
      {/* Glow Ambient Lights */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/15 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-amber-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Subtle Grid Background */}
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:28px_28px] opacity-30 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          
          {/* Left Column (7 cols): Content & Search Console */}
          <div className="lg:col-span-7 space-y-7">
            
            {/* Live Status Pill */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-800/90 border border-slate-700/80 text-slate-200 text-xs font-semibold backdrop-blur-xl shadow-lg shadow-black/20">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span>120+ artisans disponibles immédiatement à Porto-Novo</span>
            </div>

            {/* Headline */}
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1]">
                Un problème ? <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500">
                  Un artisan chez vous en 20 min.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-xl font-normal leading-relaxed">
                GoRéparr est le 1er réseau de services & dépannages d'urgence certifié au Bénin. Bâtiment, mécanique, ménage, beauté et conciergerie en un clic.
              </p>
            </div>

            {/* Premium Glassmorphic Search Console */}
            <form 
              onSubmit={handleQuickDispatch}
              className="bg-slate-900/90 border border-slate-700/90 p-3 sm:p-3.5 rounded-2xl sm:rounded-3xl shadow-2xl shadow-black/50 backdrop-blur-2xl flex flex-col sm:flex-row items-center gap-3 max-w-2xl"
            >
              {/* Service Selection */}
              <div className="flex-1 w-full flex items-center gap-3 px-3.5 py-3 bg-slate-800/90 border border-slate-700/70 rounded-xl sm:rounded-2xl">
                <Wrench className="w-4 h-4 text-orange-400 shrink-0" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full bg-transparent text-white text-xs font-bold focus:outline-none cursor-pointer"
                >
                  <option value="batiment" className="bg-slate-900 text-white">🏗️ Bâtiment, Dépannage & Maintenance</option>
                  <option value="beaute" className="bg-slate-900 text-white">💇 Mode, Beauté & Bien-être</option>
                  <option value="entretien" className="bg-slate-900 text-white">🧹 Entretien, Nettoyage & Confort</option>
                  <option value="mecanique" className="bg-slate-900 text-white">🛠️ Mécanique & Mobilité</option>
                  <option value="electronique" className="bg-slate-900 text-white">⚡ Services Électroniques & Numériques</option>
                  <option value="courses" className="bg-slate-900 text-white">📦 Courses & Autres Services</option>
                </select>
              </div>

              {/* Location Input */}
              <div className="flex-1 w-full flex items-center gap-3 px-3.5 py-3 bg-slate-800/90 border border-slate-700/70 rounded-xl sm:rounded-2xl">
                <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Quartier (ex: Haie Vive)..."
                  className="w-full bg-transparent text-white text-xs font-semibold placeholder-slate-400 focus:outline-none"
                />
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-3.5 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs rounded-xl sm:rounded-2xl shadow-xl shadow-orange-500/30 transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2 shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>Commander</span>
              </button>
            </form>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
              <Link to="/services" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2">
                  <span>Voir les 6 domaines d'intervention</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
              <Link to="/artisan-dashboard" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-800/90 border border-slate-700 hover:bg-slate-800 text-white font-bold text-xs transition-colors">
                  Espace Artisan Pro
                </button>
              </Link>
            </div>

            {/* Pure SVG Icon Proofs */}
            <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-400">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Artisans 100% Vérifiés
              </span>
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-400" /> Intervention 7j/7
              </span>
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" /> Prix Fixés à l'avance
              </span>
            </div>

          </div>

          {/* Right Column (5 cols): High Definition Photography Banner */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-700/80 bg-slate-900 group">
              
              {/* Photo */}
              <img 
                src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80" 
                alt="Technicien professionnel GoRéparr"
                className="w-full h-[420px] lg:h-[480px] object-cover object-center group-hover:scale-105 transition-transform duration-700 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent"></div>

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
