import { useState } from 'react'
import { 
  CreditCard, 
  Smartphone, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  ArrowUpRight,
  ShieldCheck,
  Search,
  Percent,
  Coins,
  Calculator,
  Zap
} from 'lucide-react'
import fontConfig, { calculateOrderFinancials, calculateMonthlyPlatformRevenue } from '@/config/revenueConfig'

export default function AdminPayments() {
  const [searchQuery, setSearchQuery] = useState('')
  const [simArtisans, setSimArtisans] = useState(50)
  const [simVolume, setSimVolume] = useState(2500000)

  const retentionCalc = calculateMonthlyPlatformRevenue(simArtisans, simVolume)

  const financialKPIs = [
    { label: 'Volume d\'affaires Brut (GMV)', value: '3 250 000 FCFA', change: '+18.2% ce mois', isUp: true },
    { label: 'Commission GoRéparr (10%)', value: '325 000 FCFA', change: '+15.4% ce mois', isUp: true },
    { label: 'Cotisations Mensuelles Artisans (500F)', value: `${(simArtisans * fontConfig.monthlyArtisanSubscription).toLocaleString()} FCFA`, change: `${simArtisans} artisans actifs`, isUp: true },
    { label: 'Virements Mobile Money en attente', value: '185 000 FCFA', change: '4 demandes', isUp: false }
  ]

  const payoutRequests = [
    {
      id: 'PAY-7701',
      artisan: 'Marc Dossou (Électricité)',
      phone: '+229 97 11 22 33',
      provider: 'MTN Mobile Money',
      amount: '45 000 FCFA',
      status: 'En attente',
      date: '2026-08-22 09:30'
    },
    {
      id: 'PAY-7702',
      artisan: 'Koffi A. Marius (Plomberie)',
      phone: '+229 96 88 77 66',
      provider: 'Moov Money',
      amount: '60 000 FCFA',
      status: 'En attente',
      date: '2026-08-22 08:15'
    },
    {
      id: 'PAY-7703',
      artisan: 'Ines Kpedin (Coiffure)',
      phone: '+229 62 77 88 99',
      provider: 'MTN Mobile Money',
      amount: '30 000 FCFA',
      status: 'Validé',
      date: '2026-08-21 16:45'
    },
    {
      id: 'PAY-7704',
      artisan: 'Sylvestre Lawani (Clim)',
      phone: '+229 90 44 55 66',
      provider: 'MTN Mobile Money',
      amount: '50 000 FCFA',
      status: 'Validé',
      date: '2026-08-21 12:10'
    }
  ]

  const handleApprovePayout = (payId, amount, artisan) => {
    alert(`Virement Mobile Money de ${amount} approuvé pour ${artisan} ! Le compte Mobile Money est crédité immédiatement.`)
  }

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
            Config: src/config/revenueConfig.js
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Rules Details */}
          <div className="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
              <Percent className="w-4 h-4" /> Commission sur Prestation
            </div>
            <p className="text-2xl font-black text-white">{fontConfig.commissionRate * 100}%</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Prélevés automatiquement sur chaque intervention validée. Sur 15.000 FCFA, <strong>1.500 FCFA</strong> reviennent à l'admin et <strong>13.500 FCFA</strong> à l'artisan.
            </p>
          </div>

          <div className="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <Coins className="w-4 h-4" /> Cotisation Mensuelle Artisan
            </div>
            <p className="text-2xl font-black text-white">{fontConfig.monthlyArtisanSubscription.toLocaleString()} FCFA / mois</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Frais d'accès mensuels récurrents ou retenus sur le solde de chaque artisan partenaire actif sur la plateforme.
            </p>
          </div>

          <div className="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/80 space-y-3 md:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-xs font-bold text-sky-400 uppercase tracking-wider">
              <span>Simulation Revenu Net Admin</span>
              <Zap className="w-4 h-4" />
            </div>
            <p className="text-3xl font-black text-emerald-400">{retentionCalc.totalPlatformRevenue.toLocaleString()} FCFA / mois</p>
            <div className="text-xs text-slate-300 space-y-1 pt-1 border-t border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">Commissions ({fontConfig.commissionRate * 100}%):</span>
                <span className="font-mono font-bold text-white">{retentionCalc.commissionsRevenue.toLocaleString()} F</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cotisations ({simArtisans} artisans x 500F):</span>
                <span className="font-mono font-bold text-white">{retentionCalc.subscriptionsRevenue.toLocaleString()} F</span>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Sim Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-700/80">
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1 font-semibold">
              <span>Artisans Partenaires Actifs :</span>
              <span className="font-mono text-orange-400 font-bold">{simArtisans} artisans</span>
            </div>
            <input
              type="range"
              min="10"
              max="500"
              step="5"
              value={simArtisans}
              onChange={(e) => setSimArtisans(Number(e.target.value))}
              className="w-full accent-orange-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1 font-semibold">
              <span>Volume Mensuel des Prestations :</span>
              <span className="font-mono text-emerald-400 font-bold">{simVolume.toLocaleString()} FCFA</span>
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
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                <th className="p-4">Réf Virement</th>
                <th className="p-4">Artisan Bénéficiaire</th>
                <th className="p-4">Moyen de Paiement</th>
                <th className="p-4">Montant demandée</th>
                <th className="p-4">Statut</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payoutRequests.map((pay) => (
                <tr key={pay.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-4 font-mono font-bold text-slate-900">
                    {pay.id}
                    <span className="text-[10px] text-slate-400 block font-normal">{pay.date}</span>
                  </td>
                  <td className="p-4">
                    <p className="font-extrabold text-slate-900">{pay.artisan}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{pay.phone}</p>
                  </td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-lg bg-yellow-50 text-yellow-800 border border-yellow-200 text-[10px] font-bold flex items-center gap-1 w-fit">
                      <Smartphone className="w-3 h-3 text-yellow-600" /> {pay.provider}
                    </span>
                  </td>
                  <td className="p-4 font-black text-slate-900 text-sm">
                    {pay.amount}
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      pay.status === 'En attente' 
                        ? 'bg-amber-100 text-amber-800 border border-amber-200 animate-pulse' 
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}>
                      {pay.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {pay.status === 'En attente' ? (
                      <button
                        onClick={() => handleApprovePayout(pay.id, pay.amount, pay.artisan)}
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
        </div>
      </div>

    </div>
  )
}
