import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Star, MapPin, CheckCircle } from 'lucide-react'

export default function Hero() {
  return (
    <section className="bg-slate-50 py-12 lg:py-20 border-b border-slate-200/80 text-left">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Real human status pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-800 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              <span>+350 artisans certifiés disponibles à Cotonou</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              Tous vos services <br className="hidden sm:inline" />
              <span className="text-orange-600">en un seul numéro.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl font-normal leading-relaxed">
              <strong className="text-slate-900 font-semibold">Rapide. Fiable. Professionnel.</strong><br />
              GoRéparr trouve le meilleur artisan vérifié près de chez vous en quelques minutes.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              <Link to="/services" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2">
                  <span>Commander maintenant</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
              <Link to="/dashboard/become-artisan" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-sm transition-colors">
                  Devenir partenaire
                </button>
              </Link>
            </div>

            {/* Real Trust Proof */}
            <div className="pt-6 border-t border-slate-200/80 flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-600">
              <span className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Artisans 100% Assurés
              </span>
              <span className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> Note 4.8/5 (1 200+ avis)
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-blue-600" /> Paiement après intervention
              </span>
            </div>

          </div>

          {/* Right Column: Real High-Res Photography */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-white">
              <img 
                src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1000&q=80" 
                alt="Artisan technicien GoRéparr"
                className="w-full h-[420px] object-cover object-center"
              />
              
              {/* Floating Real Info Card */}
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-lg flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500 text-white font-bold flex items-center justify-center text-sm shadow">
                    GR
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Intervention Rapide</p>
                    <p className="text-[11px] text-slate-500">Un artisan chez vous en &lt; 30 min</p>
                  </div>
                </div>

                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                  En direct à Cotonou
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  )
}
