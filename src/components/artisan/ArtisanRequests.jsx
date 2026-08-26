import { useState } from 'react'
import { 
  Radio, 
  MapPin, 
  Wrench, 
  CheckCircle2, 
  XCircle, 
  Phone, 
  Clock, 
  Search, 
  Filter, 
  Zap, 
  AlertCircle,
  Navigation
} from 'lucide-react'

export default function ArtisanRequests() {
  const [filterCategory, setFilterCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const requests = [
    {
      id: 'GR-1048',
      client: 'Marc S.',
      phone: '+229 97 45 67 89',
      service: 'Fuite d\'eau majeure sous évier',
      category: 'plomberie',
      location: 'Ouando, Porto-Novo',
      distance: '1.2 km (à ~5 min)',
      time: 'À l\'instant',
      estPrice: '4 500 - 7 000 FCFA',
      urgent: true,
      description: 'L\'eau s\'écoule abondamment sous l\'évier de la cuisine. Robinet de fermeture coincé.'
    },
    {
      id: 'GR-1049',
      client: 'Entreprise BenOffice',
      phone: '+229 96 11 22 33',
      service: 'Remplacement disjoncteur différentiel',
      category: 'elec',
      location: 'Tokpota, Porto-Novo',
      distance: '3.4 km (à ~12 min)',
      time: 'Il y a 8 min',
      estPrice: '12 000 - 15 000 FCFA',
      urgent: false,
      description: 'Panne de courant partielle dans les bureaux. Disjoncteur sautant à chaque réarmement.'
    },
    {
      id: 'GR-1050',
      client: 'Koffi Bienvenu',
      phone: '+229 95 88 99 00',
      service: 'Panne de démarrage Moto Zing 125',
      category: 'moto',
      location: 'Djassin, Porto-Novo',
      distance: '2.0 km (à ~7 min)',
      time: 'Il y a 15 min',
      estPrice: '5 000 - 8 000 FCFA',
      urgent: fontAwesomeIcon => true,
      description: 'Moto refusant de démarrer devant le supermarché. Batterie neuve.'
    }
  ]

  const filteredRequests = requests.filter(req => {
    const matchesCategory = filterCategory === 'all' || req.category === filterCategory
    const matchesSearch = req.service.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          req.location.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  return (
    <div className="space-y-8 text-left">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Radio className="w-6 h-6 text-orange-500 animate-pulse" /> Radar des Missions
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Acceptez des dépannages d'urgence à proximité et démarrez l'intervention en temps réel.
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-4">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par quartier ou type de panne..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilterCategory('all')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterCategory === 'all' ? 'bg-orange-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Toutes (3)
          </button>
          <button
            onClick={() => setFilterCategory('plomberie')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterCategory === 'plomberie' ? 'bg-orange-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Plomberie
          </button>
          <button
            onClick={() => setFilterCategory('elec')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterCategory === 'elec' ? 'bg-orange-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Électricité
          </button>
          <button
            onClick={() => setFilterCategory('moto')}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              filterCategory === 'moto' ? 'bg-orange-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Moto
          </button>
        </div>
      </div>

      {/* Requests Cards List */}
      <div className="space-y-4">
        {filteredRequests.map((req) => (
          <div key={req.id} className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition-all space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center font-extrabold shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-400">{req.id}</span>
                    {req.urgent && (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold flex items-center gap-1">
                        <Zap className="w-3 h-3 fill-red-500" /> Dépannage Urgent
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-black text-slate-900">{req.service}</h3>
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-xl font-black text-orange-600">{req.estPrice}</p>
                <p className="text-xs text-slate-400 flex items-center sm:justify-end gap-1">
                  <Clock className="w-3.5 h-3.5" /> Reçu {req.time}
                </p>
              </div>
            </div>

            {/* Description & Distance */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1">
                <p className="font-bold text-slate-900">Détails du problème :</p>
                <p>{req.description}</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1">
                <p className="font-bold text-slate-900">Localisation du client :</p>
                <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <MapPin className="w-4 h-4 text-orange-500" /> {req.location} • <span className="text-emerald-600 font-bold">{req.distance}</span>
                </p>
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
              <button className="w-full sm:flex-1 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Accepter la mission</span>
              </button>
              <a 
                href={`https://www.google.com/maps/dir/?api=1&destination=${req.latitude || 6.4969},${req.longitude || 2.6289}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-colors flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>Itinéraire GPS</span>
              </a>
              <a 
                href={`tel:${req.phone}`}
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-orange-400" />
                <span>Appeler Client</span>
              </a>
              <button className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs transition-colors">
                Décline
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  )
}
