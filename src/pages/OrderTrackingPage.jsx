import { useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { 
  CheckCircle2, 
  Clock, 
  MapPin, 
  PhoneCall, 
  MessageSquare, 
  Bike, 
  Star, 
  ShieldCheck, 
  Navigation,
  ChevronLeft
} from 'lucide-react'

export default function OrderTrackingPage() {
  const [currentStep, setCurrentStep] = useState(2) // 1: Confirmée, 2: En route, 3: Arrivé, 4: Intervention, 5: Terminée

  const trackingInfo = {
    orderId: 'GR-2024-9042',
    artisan: {
      name: 'Koffi A. Marius',
      trade: 'Mécanicien Moto',
      rating: 4.8,
      reviewsCount: 230,
      phone: '+229 97 00 11 22',
      vehicle: 'Yamaha Crypton BE 1234'
    },
    distance: '2,8 km',
    eta: '14 min',
    userAddress: 'Haie Vive, Cotonou'
  }

  const steps = [
    { num: 1, label: 'Commande confirmée', done: true },
    { num: 2, label: 'En route vers vous', active: true, done: true },
    { num: 3, label: 'Arrivé chez vous', done: false },
    { num: 4, label: 'Intervention', done: false },
    { num: 5, label: 'Terminée', done: false }
  ]

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 text-left">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/dashboard/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-1">
              <ChevronLeft className="w-4 h-4" />
              <span>Mes commandes</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Votre professionnel arrive</h1>
            <p className="text-xs text-slate-500 mt-0.5">Restez informé en temps réel de la géolocalisation de l'artisan</p>
          </div>

          <span className="px-3 py-1 bg-amber-100 text-amber-800 border border-amber-200 rounded-full text-xs font-bold w-max flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
            En route (ETA ~{trackingInfo.eta})
          </span>
        </div>

        {/* Main Grid: Card & Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Artisan Card */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
            
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 text-white font-bold text-lg flex items-center justify-center shadow">
                KM
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-slate-900 text-base">{trackingInfo.artisan.name}</h3>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">Vérifié</span>
                </div>
                <p className="text-xs text-slate-500">{trackingInfo.artisan.trade}</p>
                <div className="flex items-center gap-1 text-xs text-amber-600 mt-1 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{trackingInfo.artisan.rating}</span>
                  <span className="text-slate-400 font-normal">({trackingInfo.artisan.reviewsCount} avis)</span>
                </div>
              </div>
            </div>

            {/* Distance ETA banner */}
            <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Distance restante</span>
                <span className="text-base font-extrabold text-slate-900">{trackingInfo.distance}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Temps d'arrivée</span>
                <span className="text-base font-extrabold text-orange-600">{trackingInfo.eta}</span>
              </div>
            </div>

            {/* Vehicle info */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-slate-200 text-slate-700">
                <Bike className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{trackingInfo.artisan.vehicle}</p>
                <p className="text-[11px] text-slate-500">Véhicule de fonction certifié GoRéparr</p>
              </div>
            </div>

            {/* Direct Contacts */}
            <div className="flex items-center gap-3 pt-2">
              <a href={`tel:${trackingInfo.artisan.phone}`} className="flex-1">
                <button className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow flex items-center justify-center gap-2">
                  <PhoneCall className="w-4 h-4 text-emerald-400" />
                  <span>Appeler</span>
                </button>
              </a>
              <button className="p-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors">
                <MessageSquare className="w-5 h-5" />
              </button>
            </div>

          </div>

          {/* Right Live Map Visualisation Simulation */}
          <div className="lg:col-span-7 bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-lg text-white relative overflow-hidden flex flex-col justify-between min-h-[320px]">
            
            {/* Map Grid graphic background */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#F97316_1px,transparent_1px)] [background-size:16px_16px]"></div>

            <div className="relative z-10 flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-200 text-xs font-bold border border-slate-700 flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-orange-400 animate-spin" /> Carte Cotonou en direct
              </span>
            </div>

            {/* Route Simulation SVG Graphic */}
            <div className="relative z-10 py-12 flex items-center justify-around">
              {/* Artisan Pin */}
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-lg ring-4 ring-orange-500/30 animate-bounce">
                  <Bike className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold text-white mt-2">Artisan (2,8 km)</span>
              </div>

              {/* Route Line */}
              <div className="flex-1 max-w-xs mx-4 h-1.5 bg-slate-700 rounded-full relative overflow-hidden">
                <div className="h-full bg-gradient-to-r from-orange-500 to-amber-400 w-2/3 animate-pulse"></div>
              </div>

              {/* Client Pin */}
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg ring-4 ring-emerald-500/30">
                  <MapPin className="w-6 h-6 fill-white" />
                </div>
                <span className="text-xs font-bold text-white mt-2">{trackingInfo.userAddress}</span>
              </div>
            </div>

            <div className="relative z-10 text-xs text-slate-400 text-center">
              Mis à jour il y a 5 secondes • Géolocalisation sécurisée
            </div>

          </div>

        </div>

        {/* Bottom Horizontal Timeline Progress Tracker */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-6">Évolution de l'intervention</h3>
          
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 relative text-center">
            {steps.map((step) => (
              <div key={step.num} className="flex flex-col items-center relative z-10">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs mb-2 transition-all ${
                  step.active 
                    ? 'bg-orange-500 text-white ring-4 ring-orange-100 shadow-md animate-bounce'
                    : step.done 
                    ? 'bg-emerald-500 text-white' 
                    : 'bg-slate-100 text-slate-400'
                }`}>
                  {step.done ? <CheckCircle2 className="w-5 h-5" /> : step.num}
                </div>
                <span className={`text-xs font-bold ${step.active ? 'text-orange-600' : step.done ? 'text-slate-900' : 'text-slate-400'}`}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>

      </main>

      <Footer />
    </div>
  )
}
