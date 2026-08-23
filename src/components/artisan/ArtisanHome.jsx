import { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  Radio, 
  Wallet, 
  CheckCircle2, 
  Star, 
  MapPin, 
  Clock, 
  Phone, 
  Navigation, 
  ShieldCheck, 
  TrendingUp, 
  Zap, 
  ArrowRight,
  AlertCircle
} from 'lucide-react'

export default function ArtisanHome() {
  const [activeTab, setActiveTab] = useState('urgentes')
  const [acceptedJobs, setAcceptedJobs] = useState([
    {
      id: 'GR-9941',
      client: 'Sylvie K.',
      phone: '+229 97 12 34 56',
      service: 'Installation Chauffe-eau 80L',
      location: 'Djassin, Porto-Novo (à ~2.1 km)',
      time: 'Aujourd\'hui, 15:30',
      price: '18 500 FCFA',
      status: 'Confirmé'
    }
  ])

  const pendingRequests = [
    {
      id: 'GR-1048',
      client: 'Marc S.',
      service: 'Fuite d\'eau sous évier (Urgence)',
      location: 'Ouando, Porto-Novo',
      distance: '1.2 km (à ~5 min)',
      time: 'À l\'instant',
      estPrice: '4 500 - 7 000 FCFA',
      urgent: true
    },
    {
      id: 'GR-1049',
      client: 'Entreprise BenOffice',
      service: 'Remplacement disjoncteur principal',
      location: 'Tokpota, Porto-Novo',
      distance: '3.4 km (à ~12 min)',
      time: 'Il y a 8 min',
      estPrice: '12 000 - 15 000 FCFA',
      urgent: false
    }
  ]

  const handleAcceptJob = (job) => {
    setAcceptedJobs([...acceptedJobs, {
      id: job.id,
      client: job.client,
      phone: '+229 96 00 00 00',
      service: job.service,
      location: job.location,
      time: 'Immédiat',
      price: job.estPrice,
      status: 'En route'
    }])
  }

  return (
    <div className="space-y-8 text-left">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white border border-slate-800 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-extrabold border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Statut : En Ligne
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Bonjour, Koffi Marius 👋
          </h1>
          <p className="text-sm text-slate-300">
            Vous avez <strong className="text-orange-400 font-extrabold">2 demandes d'intervention</strong> en attente autour de vous à Porto-Novo.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 shrink-0">
          <Link to="/artisan-dashboard/requests">
            <button className="px-5 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/20 transition-all flex items-center gap-2">
              <Radio className="w-4 h-4" />
              <span>Voir le Radar (2)</span>
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Solde Disponible</span>
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">145 000 FCFA</p>
          <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +18% par rapport au mois dernier
          </p>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Interventions</span>
            <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">48 missions</p>
          <p className="text-xs text-slate-500 font-medium">Taux d'acceptation 96%</p>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Note Clients</span>
            <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">4.9 / 5.0</p>
          <p className="text-xs text-slate-500 font-medium">Basé sur 98 avis certifiés</p>
        </div>

        {/* Card 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Temps Moyen Arrivée</span>
            <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">14 minutes</p>
          <p className="text-xs text-emerald-600 font-semibold">Excellente réactivité</p>
        </div>
      </div>

      {/* Main Grid: Radar Demandes & Interventions en Cours */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left (7 cols): Radar des demandes urgentes */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Radio className="w-5 h-5 text-orange-500 animate-pulse" /> Demandes Urgentes à Proximité
            </h2>
            <span className="text-xs font-bold px-2.5 py-1 bg-orange-100 text-orange-700 rounded-full">
              GPS Réseau Porto-Novo
            </span>
          </div>

          <div className="space-y-4">
            {pendingRequests.map((req) => (
              <div key={req.id} className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:border-orange-300 transition-all space-y-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-400">{req.id}</span>
                      {req.urgent && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold flex items-center gap-1">
                          <Zap className="w-3 h-3 fill-red-500" /> Dépannage Urgent
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">{req.service}</h3>
                    <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-orange-500" /> {req.location} • <span className="text-emerald-600 font-bold">{req.distance}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-black text-orange-600">{req.estPrice}</p>
                    <p className="text-[11px] text-slate-400">{req.time}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                  <button 
                    onClick={() => handleAcceptJob(req)}
                    className="flex-1 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Accepter l'intervention</span>
                  </button>
                  <button className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors">
                    Décline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right (5 cols): Interventions Confirmées & En Cours */}
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" /> Mes Interventions du Jour
          </h2>

          <div className="space-y-4">
            {acceptedJobs.map((job) => (
              <div key={job.id} className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-400">{job.id}</span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                    {job.status}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-extrabold text-white">{job.service}</h4>
                  <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-orange-400" /> {job.location}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between text-xs font-semibold">
                  <div>
                    <p className="text-slate-400 text-[10px]">Client</p>
                    <p className="text-white font-bold">{job.client}</p>
                  </div>
                  <a 
                    href={`tel:${job.phone}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" /> Appeler
                  </a>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-slate-400">Montant convenu :</span>
                  <span className="font-black text-orange-400 text-sm">{job.price}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Pro Tip Card */}
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start gap-3 text-xs text-amber-900 font-medium">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong>Conseil GoRéparr :</strong> Portez toujours votre badge et gilet professionnel lors des interventions d'urgence pour la sécurité du client.
            </p>
          </div>
        </div>

      </div>

    </div>
  )
}
