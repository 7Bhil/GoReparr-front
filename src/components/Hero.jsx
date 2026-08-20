import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Wrench, ShieldCheck, Star } from 'lucide-react'

export default function Hero() {
  return (
    <section className="relative bg-slate-50 py-12 md:py-20 overflow-hidden text-left border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Content Column */}
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Tous vos services <br className="hidden sm:inline" />
              <span className="text-orange-500">en un seul numéro.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl font-normal leading-relaxed">
              <strong className="text-slate-900 font-semibold">Rapide. Fiable. Professionnel.</strong><br />
              GoRéparr est là pour vous simplifier la vie au quotidien.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              <Link to="/services" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm shadow-xl shadow-orange-500/30 hover:shadow-orange-500/40 transition-all flex items-center justify-center gap-2 group">
                  <span>Commander maintenant</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </Link>
              <Link to="/dashboard/become-artisan" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-extrabold text-sm transition-all shadow-2xs">
                  Devenir partenaire
                </button>
              </Link>
            </div>

            <div className="pt-6 border-t border-slate-200/80 flex items-center gap-6 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Artisans 100% Vérifiés
              </span>
              <span className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> Note moyenne 4.8/5
              </span>
            </div>
          </div>

          {/* Right Image Illustration Column */}
          <div className="lg:col-span-5 relative flex justify-center">
            {/* Background Blob & Location Pin */}
            <div className="relative w-full max-w-md aspect-square rounded-3xl bg-gradient-to-br from-orange-100 via-slate-100 to-orange-50 p-6 flex items-center justify-center border border-slate-200/70 shadow-lg">
              
              {/* Map location pin graphic */}
              <div className="absolute top-6 right-6 w-14 h-14 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/30 animate-bounce">
                <MapPin className="w-8 h-8 fill-orange-500 text-white" />
              </div>

              {/* Artisan SVG Avatar / Graphic matching mockup */}
              <div className="w-full h-full flex items-center justify-center relative">
                <svg viewBox="0 0 200 200" className="w-full h-full text-slate-900">
                  <defs>
                    <linearGradient id="shirtGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0F172A" />
                      <stop offset="100%" stopColor="#1E293B" />
                    </linearGradient>
                  </defs>
                  
                  {/* Background Circle */}
                  <circle cx="100" cy="100" r="85" fill="#FFF" stroke="#F97316" strokeWidth="3" />
                  
                  {/* Body & Polo shirt */}
                  <path d="M40 180 C40 130, 160 130, 160 180 Z" fill="url(#shirtGrad)" />
                  {/* Orange Collar */}
                  <path d="M80 135 L100 155 L120 135" fill="none" stroke="#F97316" strokeWidth="6" strokeLinecap="round" />
                  
                  {/* Head & Cap */}
                  <circle cx="100" cy="90" r="32" fill="#7C3A1D" /> {/* Skin tone */}
                  <path d="M68 82 C68 62, 132 62, 132 82 Z" fill="#0F172A" /> {/* Navy Cap */}
                  <path d="M65 82 L135 82" stroke="#F97316" strokeWidth="4" strokeLinecap="round" /> {/* Cap brim */}
                  
                  {/* Eyes & Smile */}
                  <circle cx="90" cy="90" r="3" fill="#FFF" />
                  <circle cx="110" cy="90" r="3" fill="#FFF" />
                  <path d="M92 104 Q100 112 108 104" fill="none" stroke="#FFF" strokeWidth="3" strokeLinecap="round" />

                  {/* Wrench held by artisan */}
                  <g transform="translate(130, 100) rotate(-35)">
                    <rect x="0" y="0" width="12" height="50" rx="3" fill="#94A3B8" />
                    <circle cx="6" cy="0" r="10" fill="#94A3B8" />
                    <circle cx="6" cy="0" r="5" fill="#FFF" />
                  </g>
                </svg>

                {/* Badge Overlay */}
                <div className="absolute bottom-2 left-2 bg-white px-4 py-2 rounded-2xl shadow-md border border-slate-200 flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs">
                    <Wrench className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-900">GoRéparr Certifié</p>
                    <p className="text-[10px] text-slate-500">Service 7j/7</p>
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
