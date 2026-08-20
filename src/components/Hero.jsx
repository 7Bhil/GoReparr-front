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
  Award,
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
    <section className="relative bg-[#0F172A] text-white py-16 lg:py-24 overflow-hidden border-b border-slate-800">
      
      {/* Background Subtle Mesh */}
      <div className="absolute inset-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none"></div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col items-center text-center space-y-10">
        
        {/* Status Pill Badge with Pure Lucide Icon */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-800/90 border border-slate-700 text-slate-200 text-xs font-semibold backdrop-blur-md shadow-inner">
          <BadgeCheck className="w-4 h-4 text-orange-400 shrink-0" />
          <span>Plateforme d'artisans certifiés & géolocalisés à Cotonou</span>
        </div>

        {/* Hero Title & Headline */}
        <div className="space-y-4 max-w-4xl">
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-[1.1]">
            Tous vos services <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500">
              en un seul numéro.
            </span>
          </h1>

          <p className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            <strong className="text-white font-semibold">Rapide. Fiable. Professionnel.</strong><br />
            Trouvez un artisan vérifié en moins de 2 minutes pour vos dépannages d'urgence à domicile.
          </p>
        </div>

        {/* Interactive Instant Dispatch Form (SaaS Feature Bar) */}
        <form 
          onSubmit={handleQuickDispatch}
          className="w-full max-w-3xl bg-slate-900/90 border border-slate-700/80 p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-2xl backdrop-blur-xl flex flex-col sm:flex-row items-center gap-3"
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
              placeholder="Votre quartier (ex: Haie Vive)..."
              className="w-full bg-transparent text-white text-xs font-medium placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Action Button */}
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>Trouver un artisan</span>
          </button>
        </form>

        {/* CTA Link Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto pt-2">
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

        {/* Hero Visual Card (High Quality Photography Banner Vertically Stacked) */}
        <div className="w-full max-w-4xl pt-6">
          <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-700/80 bg-slate-900 group">
            <img 
              src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1200&q=80" 
              alt="Artisan technicien GoRéparr en intervention"
              className="w-full h-[340px] sm:h-[440px] object-cover object-center group-hover:scale-105 transition-transform duration-700 opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent"></div>
            
            {/* Floating Glassmorphic Info Card */}
            <div className="absolute bottom-6 left-6 right-6 bg-slate-900/90 backdrop-blur-xl p-4 sm:p-5 rounded-2xl border border-slate-700/80 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-orange-500 text-white font-extrabold flex items-center justify-center text-sm shadow-md shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-white flex items-center gap-2">
                    Koffi A. Marius <BadgeCheck className="w-4 h-4 text-emerald-400" />
                  </p>
                  <p className="text-[11px] text-slate-400">Plomberie & Électricité • Arrivée estimée ~15 min</p>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs font-bold text-slate-300">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700">
                  <Clock className="w-3.5 h-3.5 text-orange-400" />
                  <span>Intervention 7j/7</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Garantie 30 jours</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Pure Lucide SVG Icons Trust Proof Bar */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-8 text-xs font-semibold text-slate-400">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Artisans 100% Assurés</span>
          </span>
          <span className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-400" />
            <span>Arrivée en &lt; 30 minutes</span>
          </span>
          <span className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Tarifs connus à l'avance</span>
          </span>
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-400" />
            <span>Paiement après intervention</span>
          </span>
        </div>

      </div>
    </section>
  )
}
