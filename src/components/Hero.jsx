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
  const [selectedService, setSelectedService] = useState('plomberie')
  const [location, setLocation] = useState('Cotonou')
  const navigate = useNavigate()

  const handleQuickDispatch = (e) => {
    e.preventDefault()
    navigate(`/services?category=${selectedService}&location=${encodeURIComponent(location)}`)
  }

  return (
    <section className="relative bg-[#0F172A] text-white py-16 lg:py-24 overflow-hidden border-b border-slate-800 text-left">
      
      {/* Background Subtle Mesh */}
      <div className="absolute inset-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Image Banner & Glassmorphic Badge Card */}
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-700/80 bg-slate-900 group">
              <img 
                src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80" 
                alt="Artisan technicien GoRéparr en intervention"
                className="w-full h-[420px] lg:h-[480px] object-cover object-center group-hover:scale-105 transition-transform duration-700 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent"></div>
              
              {/* Floating Glassmorphic Info Badge Card */}
              <div className="absolute bottom-6 left-6 right-6 bg-slate-900/90 backdrop-blur-xl p-4 rounded-2xl border border-slate-700/80 shadow-2xl space-y-3 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500 text-white font-extrabold flex items-center justify-center text-sm shadow-md shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      Koffi A. Marius <BadgeCheck className="w-4 h-4 text-emerald-400" />
                    </p>
                    <p className="text-[11px] text-slate-400">Plomberie & Électricité • Cotonou</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pt-2 border-t border-slate-800">
                  <span className="flex items-center gap-1 text-orange-400">
                    <Clock className="w-3.5 h-3.5" /> En direct (ETA ~15 min)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                    Garantie 30 jours
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* Right Column: Title, Headline & Dispatch Form */}
          <div className="lg:col-span-7 space-y-8 order-1 lg:order-2">
            
            {/* Status Pill Badge */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-800/90 border border-slate-700 text-slate-200 text-xs font-semibold backdrop-blur-md shadow-inner">
              <BadgeCheck className="w-4 h-4 text-orange-400 shrink-0" />
              <span>Plateforme d'artisans certifiés & géolocalisés à Cotonou</span>
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1]">
                Tous vos services <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500">
                  en un seul numéro.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-xl font-normal leading-relaxed">
                <strong className="text-white font-semibold">Rapide. Fiable. Professionnel.</strong><br />
                Trouvez un artisan vérifié en moins de 2 minutes pour vos dépannages d'urgence à domicile.
              </p>
            </div>

            {/* Instant Dispatch Search Form */}
            <form 
              onSubmit={handleQuickDispatch}
              className="bg-slate-900/90 border border-slate-700/80 p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-2xl backdrop-blur-xl flex flex-col sm:flex-row items-center gap-3 max-w-2xl"
            >
              {/* Service Dropdown */}
              <div className="flex-1 w-full flex items-center gap-2.5 px-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl">
                <Wrench className="w-4 h-4 text-orange-400 shrink-0" />
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full bg-transparent text-white text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="plomberie" className="bg-slate-900 text-white">Plomberie & Fuites</option>
                  <option value="elec" className="bg-slate-900 text-white">Électricité & Panne</option>
                  <option value="moto" className="bg-slate-900 text-white">Dépannage Moto</option>
                  <option value="auto" className="bg-slate-900 text-white">Dépannage Auto</option>
                  <option value="climatisation" className="bg-slate-900 text-white">Climatisation & Froid</option>
                  <option value="menage" className="bg-slate-900 text-white">Ménage à domicile</option>
                </select>
              </div>

              {/* Location Input */}
              <div className="flex-1 w-full flex items-center gap-2.5 px-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl">
                <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Quartier (ex: Haie Vive)..."
                  className="w-full bg-transparent text-white text-xs font-medium placeholder-slate-400 focus:outline-none"
                />
              </div>

              {/* Action Button */}
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>Trouver</span>
              </button>
            </form>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              <Link to="/services" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2">
                  <span>Commander maintenant</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
              <Link to="/dashboard/become-artisan" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-800/90 border border-slate-700 hover:bg-slate-800 text-white font-bold text-xs transition-colors">
                  Devenir partenaire
                </button>
              </Link>
            </div>

            {/* SVG Icons Trust Proof Bar */}
            <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-400">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Artisans Assurés
              </span>
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-400" /> Arrivée &lt; 30 min
              </span>
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" /> Tarifs Fixés
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400" /> Paiement après
              </span>
            </div>

          </div>

        </div>
      </div>
    </section>
  )
}
