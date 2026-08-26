import { useState, useEffect } from 'react'
import { 
  CreditCard, 
  Smartphone, 
  CheckCircle2, 
  TrendingUp, 
  Search,
  Percent,
  Coins,
  Calculator,
  Zap,
  Clock
} from 'lucide-react'
import fontConfig, { calculateMonthlyPlatformRevenue } from '@/config/revenueConfig'
import { api } from '@/services/api'

export default function AdminPayments() {
  const [searchQuery, setSearchQuery] = useState('')
  const [simArtisans, setSimArtisans] = useState(50)
  const [simVolume, setSimVolume] = useState(2500000)
  const [stats, setStats] = useState(null)
  const [payouts, setPayouts] = useState([])
  const [loading, setLoading] = useState(true)

  const retentionCalc = calculateMonthlyPlatformRevenue(simArtisans, simVolume)

  const fetchPaymentsData = async () => {
    setLoading(true)
    try {
      const [statsRes, payoutsRes] = await Promise.all([
        api.get('/admin/stats').catch(() => null),
        api.get('/admin/payouts').catch(() => null)
      ])
      if (statsRes) setStats(statsRes.data || statsRes)
      if (payoutsRes) {
        const list = Array.isArray(payoutsRes) ? payoutsRes : (payoutsRes.data || [])
        setPayouts(list)
      }
    } catch (err) {
      console.warn('[AdminPayments] Failed to fetch financial data:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPaymentsData()
  }, [])

  const handleApprovePayout = async (payId) => {
    try {
      await api.post(`/admin/payouts/${payId}/approve`)
      fetchPaymentsData()
    } catch (err) {
      console.error('Failed to approve payout:', err)
    }
  }

  const gmv = stats?.financials?.gmv_total || 0
  const commission = stats?.financials?.net_commission_goreparr || 0
  const pendingPayoutAmount = stats?.payouts?.pending_amount || 0
  const pendingPayoutCount = stats?.payouts?.pending_count || 0

  const financialKPIs = [
    { label: 'Volume d\'affaires Brut (GMV)', value: `${Number(gmv).toLocaleString('fr-FR')} FCFA`, change: 'Cumul réel DB', isUp: true },
    { label: 'Commission GoRéparr (15%)', value: `${Number(commission).toLocaleString('fr-FR')} FCFA`, change: 'Commissions nettes', isUp: true },
    { label: 'Cotisations Mensuelles Artisans', value: `${(simArtisans * fontConfig.monthlyArtisanSubscription).toLocaleString('fr-FR')} FCFA`, change: `${simArtisans} artisans simulés`, isUp: true },
    { label: 'Virements Mobile Money en attente', value: `${Number(pendingPayoutAmount).toLocaleString('fr-FR')} FCFA`, change: `${pendingPayoutCount} demande(s)`, isUp: false }
  ]

  const filteredPayouts = payouts.filter(p => {
    const ref = p.payout_ref || `PAY-${p.id}`
    const artisanName = p.artisan?.workshop_name || p.artisan?.user?.name || ''
    return ref.toLowerCase().includes(searchQuery.toLowerCase()) || artisanName.toLowerCase().includes(searchQuery.toLowerCase())
  })

  return (
    <div className="space-y-8 text-left">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Finances & Virements Mobile Money</h1>
          <p className="text-xs text-slate-500 mt-1">Supervisez les encaissements, la commission de 15% et les retraits d'artisans via MTN & Moov.</p>
        </div>
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {financialKPIs.map((kpi, idx) => (
          <div key={idx} className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-bold text-slate-500">{kpi.label}</span>
            <div className="mt-3">
              <p className="text-2xl font-black text-slate-900 tracking-tight">{kpi.value}</p>
              <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> {kpi.change}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Dynamic Financial Retention & Commission Configurator */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/80 pb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/30 text-orange-400 flex items-center justify-center font-black">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Modèle Économique & Rétention GoRéparr</h2>
              <p className="text-xs text-slate-400 mt-0.5">Configuration des règles de commissionnement et revenus de plateforme</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs font-mono font-bold">
            Commission: 15%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Rules Details */}
          <div className="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
              <Percent className="w-4 h-4" /> Commission sur Prestation
            </div>
            <p className="text-2xl font-black text-white">15%</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Prélevés automatiquement sur chaque intervention validée. Sur 10.000 FCFA, <strong>1.500 FCFA</strong> reviennent à l'admin et <strong>8.500 FCFA</strong> à l'artisan.
            </p>
          </div>

          <div className="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <Coins className="w-4 h-4" /> Cotisation Mensuelle Artisan
            </div>
            <p className="text-2xl font-black text-white">500 FCFA / mois</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Frais d'accès mensuels récurrents ou retenus sur le solde de chaque artisan partenaire actif sur la plateforme.
            </p>
          </div>

          <div className="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/80 space-y-3 md:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-xs font-bold text-sky-400 uppercase tracking-wider">
              <span>Simulation Rétention Admin</span>
              <Zap className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-emerald-400">{retentionCalc.totalPlatformRevenue.toLocaleString('fr-FR')} FCFA / mois</p>
            <div className="text-xs text-slate-300 space-y-1 pt-1 border-t border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">Commissions (15%):</span>
                <span className="font-mono font-bold text-white">{retentionCalc.commissionsRevenue.toLocaleString('fr-FR')} F</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1 font-semibold">
              <span>Nombre d'Artisans Actifs Simulé :</span>
              <span className="font-mono text-orange-400 font-bold">{simArtisans} artisans</span>
            </div>
            <input
              type="range"
              min="10"
              max="500"
              step="10"
              value={simArtisans}
              onChange={(e) => setSimArtisans(Number(e.target.value))}
              className="w-full accent-orange-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1 font-semibold">
              <span>Volume Mensuel des Prestations :</span>
              <span className="font-mono text-emerald-400 font-bold">{simVolume.toLocaleString('fr-FR')} FCFA</span>
            </div>
            <input
              type="range"
              min="500000"
              max="20000000"
              step="250000"
              value={simVolume}
              onChange={(e) => setSimVolume(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Payouts Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-slate-900">Demandes de virement Mobile Money</h2>
            <p className="text-xs text-slate-500">Validez les demandes de retrait de solde des artisans qualifiés</p>
          </div>

          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher virement..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
              Chargement des virements Mobile Money...
            </div>
          ) : filteredPayouts.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">Aucune demande de virement enregistrée</p>
              <p className="text-[11px] text-slate-400">Les demandes de retrait Mobile Money des artisans s'afficheront ici.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Réf Virement</th>
                  <th className="p-4">Artisan Bénéficiaire</th>
                  <th className="p-4">Moyen de Paiement</th>
                  <th className="p-4">Montant demandé</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayouts.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4 font-mono font-bold text-slate-900">
                      {pay.payout_ref || `PAY-${pay.id}`}
                      <span className="text-[10px] text-slate-400 block font-normal">
                        {pay.created_at ? new Date(pay.created_at).toLocaleDateString('fr-FR') : 'Aujourd\'hui'}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="font-extrabold text-slate-900">{pay.artisan?.workshop_name || pay.artisan?.user?.name || 'Artisan'}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{pay.momo_number || pay.artisan?.momo_number || 'N/A'}</p>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg bg-yellow-50 text-yellow-800 border border-yellow-200 text-[10px] font-bold flex items-center gap-1 w-fit">
                        <Smartphone className="w-3 h-3 text-yellow-600" /> {pay.payment_method || 'MTN / Moov'}
                      </span>
                    </td>
                    <td className="p-4 font-black text-slate-900 text-sm">
                      {Number(pay.amount || 0).toLocaleString('fr-FR')} FCFA
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        pay.status === 'pending' || pay.status === 'en_attente'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse' 
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}>
                        {pay.status === 'pending' || pay.status === 'en_attente' ? 'En attente' : 'Validé'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {pay.status === 'pending' || pay.status === 'en_attente' ? (
                        <button
                          onClick={() => handleApprovePayout(pay.id)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow"
                        >
                          Valider le Virement
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-end gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Transmis
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  )
}
