import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { 
  Star, 
  CheckCircle2, 
  MapPin, 
  Briefcase, 
  Globe, 
  Clock, 
  PhoneCall, 
  MessageSquare, 
  Wrench,
  ShieldCheck,
  ChevronLeft
} from 'lucide-react'

export default function ArtisanProfilePage() {
  const { id } = useParams()

  const artisan = {
    id: id || 1,
    name: 'Koffi A. Marius',
    trade: 'Mécanicien Moto',
    rating: 4.8,
    reviewsCount: 230,
    isAvailable: true,
    experience: '7 ans',
    interventionsCount: '1250+',
    location: 'Porto-Novo, Bénin',
    languages: 'Français, Gun, Fon',
    zone: 'Porto-Novo et environs',
    about: 'Spécialiste en réparation et entretien de motos toutes marques. Rapide, ponctuel et professionnel.',
    servicesProposed: [
      'Dépannage moteur',
      'Changement de pièces',
      'Entretien général',
      'Diagnostic'
    ],
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80',
    phone: '+229 01 46 04 64 06'
  }

  useEffect(() => {
    document.title = `${artisan.name} (${artisan.trade}) | GoRéparr Bénin`
  }, [artisan.name, artisan.trade])

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 text-left">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Back link */}
        <Link to="/services" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900">
          <ChevronLeft className="w-4 h-4" />
          <span>Retour aux services</span>
        </Link>

        {/* Main Profile Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs relative">
          
          {/* Availability Pill Top Right */}
          <div className="absolute top-6 right-6">
            {artisan.isAvailable && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Disponible maintenant
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
            {/* Real High Quality Artisan Portrait Photo */}
            <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-md shrink-0 bg-slate-100">
              <img 
                src={artisan.avatarUrl} 
                alt={artisan.name}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{artisan.name}</h1>
              <p className="text-sm font-semibold text-slate-500">{artisan.trade}</p>
              
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs font-bold text-amber-800">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{artisan.rating}</span>
                  <span className="text-slate-400 font-normal">({artisan.reviewsCount} avis)</span>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Profil Vérifié
                </span>
              </div>
            </div>
          </div>

          {/* Details Metadata List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8 pt-6 border-t border-slate-100 text-xs text-slate-700">
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <Briefcase className="w-4 h-4 text-orange-500" />
              <span><strong>Expérience:</strong> {artisan.experience}</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <Wrench className="w-4 h-4 text-orange-500" />
              <span><strong>Interventions:</strong> {artisan.interventionsCount}</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <MapPin className="w-4 h-4 text-orange-500" />
              <span><strong>Localisation:</strong> {artisan.location}</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <Globe className="w-4 h-4 text-orange-500" />
              <span><strong>Langues:</strong> {artisan.languages}</span>
            </div>
            <div className="sm:col-span-2 flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <Clock className="w-4 h-4 text-orange-500" />
              <span><strong>Zone d'intervention:</strong> {artisan.zone}</span>
            </div>
          </div>

          {/* About Section */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">À propos</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {artisan.about}
            </p>
          </div>

          {/* Proposed Services List */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Services proposés</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {artisan.servicesProposed.map((service, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{service}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
            <Link to={`/dashboard/order?artisan=${encodeURIComponent(artisan.name)}`} className="w-full sm:flex-1">
              <button className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm">
                <Wrench className="w-4 h-4" />
                <span>Commander</span>
              </button>
            </Link>
            <a href={`tel:${artisan.phone}`} className="w-full sm:flex-1">
              <button className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2">
                <PhoneCall className="w-4 h-4 text-emerald-400" />
                <span>Appeler</span>
              </button>
            </a>
            <button className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold text-sm transition-colors flex items-center justify-center gap-2">
              <MessageSquare className="w-4 h-4 text-slate-500" />
              <span>Message</span>
            </button>
          </div>

        </div>

      </main>

      <Footer />
    </div>
  )
}
