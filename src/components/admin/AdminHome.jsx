import { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  ShoppingBag, 
  UserCheck, 
  Users, 
  CreditCard, 
  TrendingUp, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  ArrowUpRight,
  ShieldCheck,
  Wrench,
  ChevronRight
} from 'lucide-react'

export default function AdminHome() {
  const kpis = [
    { 
      label: 'Commandes aujourd\'hui', 
      value: '128', 
      change: '+14% vs hier', 
      isUp: true, 
      icon: ShoppingBag, 
      color: 'text-blue-600', 
      bgColor: 'bg-blue-50 border-blue-200' 
    },
    { 
      label: 'Artisans en patrouille', 
      value: '356', 
      change: '88% disponibles', 
      isUp: true, 
      icon: UserCheck, 
      color: 'text-emerald-600', 
      bgColor: 'bg-emerald-50 border-emerald-200' 
    },
    { 
      label: 'Clients inscrits', 
      value: '2 458', 
      change: '+28 nouveaux ce mois', 
      isUp: true, 
      icon: Users, 
      color: 'text-purple-600', 
      bgColor: 'bg-purple-50 border-purple-200' 
    },
    { 
      label: 'Revenus plateforme (15%)', 
      value: '487 500 FCFA', 
      change: '+18.5% ce mois', 
      isUp: true, 
      icon: CreditCard, 
      color: 'text-orange-600', 
      bgColor: 'bg-orange-50 border-orange-200' 
    }
  ]

  const liveInterventions = [
    { id: 'GR-8849', client: 'Aubin Houessou', artisan: 'Pierre M. (Plomberie)', location: 'Porto-Novo (Djassin)', status: 'En cours', time: 'Arrivée ~8m', urgency: 'Urgent' },
    { id: 'GR-8848', client: 'Syntyche Ahouandjinou', artisan: 'Marc D. (Électricité)', location: 'Porto-Novo (Ouando)', status: 'En cours', time: 'Sur place', urgency: 'Normal' },
    { id: 'GR-8847', client: 'Brice Agbossou', artisan: 'Koffi M. (Moto)', location: 'Porto-Novo (Tokpota)', status: 'En attente', time: 'Recherche...', urgency: 'Urgent' },
    { id: 'GR-8846', client: 'Fabrice K.', artisan: 'Sylvestre L. (Clim)', location: 'Porto-Novo (Avakpa)', status: 'Terminée', time: 'Terminée 14:10', urgency: 'Normal' },
  ]

  const pendingArtisans = [
    { id: 1, name: 'Rodrigue Zannou', domain: 'Bâtiment (Électricité)', location: 'Porto-Novo', doc: 'CNI + IFU Vérifiés', status: 'En attente' },
    { id: 2, name: 'Chantal Dossou', domain: 'Mode & Beauté (Coiffure)', location: 'Porto-Novo', doc: 'CNI Vérifiée', status: 'En attente' },
    { id: 3, name: 'Emile Sossou', domain: 'Mécanique Auto', location: 'Porto-Novo', doc: 'Diplôme + CNI', status: 'En attente' },
  ]

  return (
    <div className="space-y-8 text-left">
      
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-orange-400">Vue d'ensemble Réseau</span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Tableau de Bord Général</h1>
          <p className="text-xs text-slate-300">Surveillance du dispatch GPS, des commandes et des validations d'artisans en temps réel.</p>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <Link to="/admin/artisans">
            <button className="px-4 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2">
              <UserCheck className="w-4 h-4" />
              <span>Valider les artisans (5)</span>
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon
          return (
            <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-500">{kpi.label}</span>
                <div className={`p-2.5 rounded-2xl ${kpi.bgColor}`}>
                  <Icon className={`w-5 h-5 ${kpi.color}`} />
                </div>
              </div>

              <div>
                <p className="text-2xl font-black text-slate-900 tracking-tight">{kpi.value}</p>
                <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{kpi.change}</span>
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Main Charts & Live Radar Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (8 cols): Realtime Interventions Feed */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900">Interventions en temps réel</h2>
              <p className="text-xs text-slate-500">Flux des dépannages en cours à Porto-Novo et environs</p>
            </div>
            <Link to="/admin/orders" className="text-xs font-bold text-orange-600 hover:underline flex items-center gap-1">
              <span>Voir tout</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {liveInterventions.map((order) => (
              <div key={order.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors rounded-2xl px-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-extrabold text-xs shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-slate-900">{order.id}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        order.urgency === 'Urgent' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {order.urgency}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{order.client} &bull; <span className="text-slate-500 font-normal">{order.artisan}</span></p>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-orange-500" /> {order.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    order.status === 'En cours' ? 'bg-amber-100 text-amber-800' :
                    order.status === 'En attente' ? 'bg-red-100 text-red-700 animate-pulse' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {order.status} ({order.time})
                  </span>
                  <Link to="/admin/orders">
                    <button className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors">
                      Gérer
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (4 cols): Pending Artisan Verification Widget */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-black text-slate-900">Artisans à valider</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">3 dossiers</span>
            </div>

            <div className="space-y-3">
              {pendingArtisans.map((artisan) => (
                <div key={artisan.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold text-slate-900">{artisan.name}</p>
                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">{artisan.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium">{artisan.domain}</p>
                  <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" /> {artisan.doc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <Link to="/admin/artisans" className="w-full pt-2">
            <button className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow transition-all flex items-center justify-center gap-2">
              <span>Accéder à la modération complète</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </Link>
        </div>

      </div>

    </div>
  )
}
