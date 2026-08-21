import { useState } from 'react'
import { 
  CreditCard, 
  Smartphone, 
  CheckCircle2, 
  Clock, 
  TrendingUp, 
  ArrowUpRight,
  ShieldCheck,
  Search
} from 'lucide-react'

export default function AdminPayments() {
  const [searchQuery, setSearchQuery] = useState('')

  const financialKPIs = [
    { label: 'Volume d\'affaires Brut (GMV)', value: '3 250 000 FCFA', change: '+18.2% ce mois', isUp: true },
    { label: 'Commission GoRéparr (15%)', value: '487 500 FCFA', change: '+15.4% ce mois', isUp: true },
    { label: 'Revenu Net Artisans (85%)', value: '2 762 500 FCFA', change: '+19.1% ce mois', isUp: true },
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
