import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  Headphones, 
  UserCheck, 
  HelpCircle, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowUpRight,
  ShieldCheck,
  MessageSquare
} from 'lucide-react'
import { api } from '@/services/api'

export default function SupportHome() {
  const [stats, setStats] = useState(null)
  const [pendingArtisans, setPendingArtisans] = useState([])
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    Promise.all([
      api.get('/admin/stats').catch(() => null),
      api.get('/admin/artisans/pending').catch(() => null),
      api.get('/admin/complaints').catch(() => null)
    ]).then(([statsData, artisansData, complaintsData]) => {
      if (!isMounted) return

      if (statsData) setStats(statsData?.data || statsData)
      if (artisansData) setPendingArtisans(Array.isArray(artisansData) ? artisansData : artisansData.data || [])
      if (complaintsData) setComplaints(Array.isArray(complaintsData) ? complaintsData : complaintsData.data || [])
    }).finally(() => {
      if (isMounted) setLoading(false)
    })

    return () => { isMounted = false }
  }, [])

  const pendingComplaints = complaints.filter(c => c.status === 'en_attente' || c.status === 'ouvert')

  const kpis = [
    { 
      label: 'Candidatures Artisans', 
      value: `${pendingArtisans.length} en attente`, 
      detail: 'Demandes à valider', 
      icon: UserCheck, 
      color: 'text-amber-600', 
      bgColor: 'bg-amber-50 border-amber-200',
      link: '/service-client/artisans'
    },
    { 
      label: 'Plaintes Non Résolues', 
      value: `${pendingComplaints.length} tickets`, 
      detail: 'En attente de réponse', 
      icon: HelpCircle, 
      color: 'text-rose-600', 
      bgColor: 'bg-rose-50 border-rose-200',
      link: '/service-client/complaints'
    },
    { 
      label: 'Artisans Déjà Validés', 
      value: `${stats?.artisans?.approved || 0} approuvés`, 
      detail: 'Dossiers conformes', 
      icon: CheckCircle2, 
      color: 'text-emerald-600', 
      bgColor: 'bg-emerald-50 border-emerald-200',
      link: '/service-client/artisans'
    },
    { 
      label: 'Total Réclamations', 
      value: `${complaints.length} au total`, 
      detail: 'Historique des requêtes', 
      icon: MessageSquare, 
      color: 'text-blue-600', 
      bgColor: 'bg-blue-50 border-blue-200',
      link: '/service-client/complaints'
    }
  ]

  return (
    <div className="space-y-8 text-left font-sans">
      
      {/* Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0E3864] to-slate-800 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full bg-amber-500 text-xs font-bold uppercase tracking-wider text-white inline-block mb-2">
            Pôle Relation Client
          </span>
          <h1 className="text-xl sm:text-2xl font-bold font-heading">
            Espace Service Client & Réclamations
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Gérez les demandes d'adhésion des artisans, répondez aux plaintes des clients et assurez un service après-vente d'excellence.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link to="/service-client/artisans">
            <button className="px-4 py-2.5 rounded-xl bg-[#FD6D00] hover:bg-[#E06000] text-white text-xs font-bold transition-all shadow-md">
              Examiner Candidatures
            </button>
          </Link>
          <Link to="/service-client/complaints">
            <button className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20">
              Traiter Plaintes
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((c, i) => {
          const Icon = c.icon
          return (
            <Link key={i} to={c.link} className="block group">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-3 rounded-xl border ${c.bgColor} ${c.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FD6D00] transition-colors" />
                </div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{c.label}</p>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{c.value}</h3>
                <p className="text-xs text-slate-400 mt-1">{c.detail}</p>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Two columns: Pending Artisans & Open Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Pending Artisans */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base font-heading">Candidatures Artisans à Valider</h3>
              <p className="text-xs text-slate-500">Examen des pièces justificatives (CNI, IFU, Attestations)</p>
            </div>
            <Link to="/service-client/artisans" className="text-xs font-bold text-[#FD6D00] hover:underline">
              Tout voir ({pendingArtisans.length})
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {pendingArtisans.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                Toutes les candidatures ont été traitées.
              </div>
            ) : (
              pendingArtisans.slice(0, 4).map((artisan) => (
                <div key={artisan.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {artisan.workshop_name || artisan.user?.name || 'Artisan Postulant'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {artisan.trade || artisan.domain} • {artisan.city || 'Bénin'}
                    </p>
                  </div>
                  <Link to="/service-client/artisans">
                    <button className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors">
                      Valider
                    </button>
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Complaints Overview */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base font-heading">Dernières Plaintes & Tickets</h3>
              <p className="text-xs text-slate-500">Réclamations clients et artisans</p>
            </div>
            <Link to="/service-client/complaints" className="text-xs font-bold text-[#FD6D00] hover:underline">
              Traiter ({complaints.length})
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {complaints.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                Aucune plainte enregistrée pour le moment.
              </div>
            ) : (
              complaints.slice(0, 4).map((complaint) => (
                <div key={complaint.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {complaint.subject || `Plainte #${complaint.id}`}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Par : <strong>{complaint.user?.name || 'Utilisateur'}</strong> • Statut : <span className="uppercase font-semibold text-rose-600">{complaint.status}</span>
                    </p>
                  </div>
                  <Link to="/service-client/complaints">
                    <button className="px-3 py-1.5 rounded-lg bg-[#FD6D00] hover:bg-[#E06000] text-white text-[11px] font-bold transition-colors">
                      Répondre
                    </button>
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  )
}
