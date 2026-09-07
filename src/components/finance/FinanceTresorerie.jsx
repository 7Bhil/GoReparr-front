import { useState } from 'react'
import { Landmark, ArrowUpRight, ArrowDownRight, RefreshCw, CheckCircle2, DollarSign } from 'lucide-react'

export default function FinanceTresorerie() {
  const [bankAccounts] = useState([
    {
      id: 1,
      institution: 'Bank of Africa (BOA Bénin)',
      type: 'Compte Courant Entreprise (XOF)',
      rib: 'BJ061 01001 002345678901 24',
      solde: 3450000,
      statut: 'Rapproché'
    },
    {
      id: 2,
      institution: 'MTN Mobile Money Bénin (Marchand)',
      type: 'Portefeuille Électronique Marchand (Collecte & Payouts)',
      rib: '+22997001122 (Merchant ID #9042)',
      solde: 890500,
      statut: 'Actif'
    },
    {
      id: 3,
      institution: 'Moov Money Bénin (Marchand)',
      type: 'Portefeuille Marchand USSD Push',
      rib: '+22995003344 (Merchant ID #7712)',
      solde: 412000,
      statut: 'Actif'
    }
  ])

  const totalTresorerie = bankAccounts.reduce((sum, b) => sum + b.solde, 0)

  return (
    <div className="space-y-6 text-left font-sans">
      
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 flex items-center gap-2">
          <Landmark className="w-6 h-6 text-emerald-600" />
          Gestion de Trésorerie & Comptes Bancaires
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Suivi de la liquidité globale, conciliation bancaire et soldes marchands Mobile Money.
        </p>
      </div>

      {/* Global Liquidity Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-200 uppercase tracking-wider">
            Disponibilités Totales Immédiates (Trésorerie Actif)
          </p>
          <h2 className="text-3xl font-extrabold font-heading mt-1">
            {Number(totalTresorerie).toLocaleString('fr-FR')} FCFA
          </h2>
          <p className="text-xs text-emerald-100 mt-1">
            Comptes banques locales + Comptes marchands MoMo
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 border border-white/20">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Rapprochement Quotidien OK
          </span>
        </div>
      </div>

      {/* Accounts List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {bankAccounts.map((acc) => (
          <div key={acc.id} className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900">{acc.institution}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                  {acc.statut}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">{acc.type}</p>
              <p className="text-[10px] font-mono text-slate-400 mt-1">{acc.rib}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Solde disponible</span>
              <span className="text-base font-extrabold text-slate-900">
                {Number(acc.solde).toLocaleString('fr-FR')} F
              </span>
            </div>
          </div>
        ))}
      </div>

    </div>
  )
}
