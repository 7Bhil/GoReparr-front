import { useState } from 'react'
import { FileText, Receipt, CheckCircle2, AlertTriangle, Scale, ArrowUpRight, HelpCircle } from 'lucide-react'

export default function FinanceFiscalite() {
  const [invoices] = useState([
    {
      id: 'MECeF-2026-0091',
      date: '2026-09-06',
      client: 'Dossou Adjovi (Client)',
      service: 'Commission Réparation Plomberie',
      ht: 3750,
      tva: 675,
      ttc: 4425,
      status: 'Normalisée DGI'
    },
    {
      id: 'MECeF-2026-0092',
      date: '2026-09-06',
      client: 'Koffi Mensah (Client)',
      service: 'Commission Électricité Bâtiment',
      ht: 2700,
      tva: 486,
      ttc: 3186,
      status: 'Normalisée DGI'
    },
    {
      id: 'MECeF-2026-0093',
      date: '2026-09-05',
      client: 'Société Horizon Bénin',
      service: 'Prestation Maintenance Locaux',
      ht: 15000,
      tva: 2700,
      ttc: 17700,
      status: 'Normalisée DGI'
    }
  ])

  return (
    <div className="space-y-6 text-left font-sans">
      
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 flex items-center gap-2">
          <FileText className="w-6 h-6 text-blue-600" />
          Fiscalité Béninoise (Code Général des Impôts - DGI)
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Suivi des obligations fiscales : Facturation normalisée e-MECeF, TVA 18%, AIB à la source et Impôt sur les Sociétés.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">TVA Facturée (18%)</span>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-200">
              Collectée
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900">3 861 FCFA</h3>
          <p className="text-[11px] text-slate-400 mt-1">Sur commissions et prestations récentes</p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">AIB Déductible / Retenu</span>
            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-200">
              1% à 5%
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900">1 250 FCFA</h3>
          <p className="text-[11px] text-slate-400 mt-1">Acompte d'impôt selon conformité IFU</p>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Statut Fiscal Entreprise</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
              À Jour
            </span>
          </div>
          <h3 className="text-xl font-bold text-emerald-600">IFU Conforme</h3>
          <p className="text-[11px] text-slate-400 mt-1">Immatriculation fiscale DGI vérifiée</p>
        </div>
      </div>

      {/* Invoices table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-xs font-bold text-slate-800">Registre des Factures Normalisées (e-MECeF)</h3>
            <p className="text-[10px] text-slate-500">Obligation légale de traçabilité des opérations commerciales</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
            Certifié DGI Bénin
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                <th className="py-3.5 px-4 font-bold">N° Facture Normalisée</th>
                <th className="py-3.5 px-4 font-bold">Date</th>
                <th className="py-3.5 px-4 font-bold">Bénéficiaire</th>
                <th className="py-3.5 px-4 font-bold">Objet Prestation</th>
                <th className="py-3.5 px-4 font-bold text-right">Montant HT</th>
                <th className="py-3.5 px-4 font-bold text-right">TVA (18%)</th>
                <th className="py-3.5 px-4 font-bold text-right">Total TTC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-blue-700">{inv.id}</td>
                  <td className="py-3 px-4 text-slate-500">{inv.date}</td>
                  <td className="py-3 px-4 font-medium text-slate-900">{inv.client}</td>
                  <td className="py-3 px-4 text-slate-600">{inv.service}</td>
                  <td className="py-3 px-4 text-right">{Number(inv.ht).toLocaleString('fr-FR')} F</td>
                  <td className="py-3 px-4 text-right text-purple-700 font-medium">+{Number(inv.tva).toLocaleString('fr-FR')} F</td>
                  <td className="py-3 px-4 text-right font-bold text-slate-900">{Number(inv.ttc).toLocaleString('fr-FR')} FCFA</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
