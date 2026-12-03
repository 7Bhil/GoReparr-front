import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Download,
  Search,
  CheckCircle2,
  Clock,
  Eye,
  X,
  Receipt,
  Loader2,
  ShieldCheck,
  Building2,
  ArrowRight
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { fetchClientInvoices, downloadInvoicePdf } from '@/services/invoices'
import { formatFcfa } from '@/utils/invoicePdf'

export default function DashboardInvoices() {
  const { user } = useAuth()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all') // all | paid | pending
  const [searchQuery, setSearchQuery] = useState('')
  const [previewInvoice, setPreviewInvoice] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let isMounted = true
    const controller = new AbortController()

    fetchClientInvoices({ user, signal: controller.signal })
      .then(({ invoices: list }) => {
        if (isMounted) setInvoices(list)
      })
      .catch((err) => {
        if (err?.isAborted) return
        if (isMounted) setInvoices([])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [user])

  const handleDownload = async (invoice) => {
    setDownloadingId(invoice.invoiceNumber)
    try {
      const { filename } = await downloadInvoicePdf(invoice, user)
      setToast(`Facture ${filename} téléchargée avec succès.`)
      setTimeout(() => setToast(null), 4000)
    } catch (err) {
      setToast(err?.message || 'Impossible de générer la facture PDF.')
      setTimeout(() => setToast(null), 4000)
    } finally {
      setDownloadingId(null)
    }
  }

  const filteredInvoices = invoices.filter((inv) => {
    const matchesStatus =
      statusFilter === 'all' ? true : inv.status === statusFilter
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.orderRef.toLowerCase().includes(q) ||
      inv.artisan.name.toLowerCase().includes(q) ||
      inv.items.some((item) => item.label.toLowerCase().includes(q))
    return matchesStatus && matchesSearch
  })

  const totalBilled = invoices.reduce((sum, inv) => sum + inv.totalTtc, 0)
  const totalPaid = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + inv.totalTtc, 0)
  const pendingCount = invoices.filter((inv) => inv.status !== 'paid').length
  const totalTva = invoices.reduce((sum, inv) => sum + inv.tvaAmount, 0)

  return (
    <div className="space-y-6 text-left font-sans">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 font-heading flex items-center gap-2.5">
            <Receipt className="w-6 h-6 text-[#FD6D00]" />
            <span>Mes Factures &amp; Reçus PDF</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Consultez vos factures générées automatiquement et téléchargez vos justificatifs officiels au format PDF.
          </p>
        </div>
        <Link
          to="/dashboard/orders"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-sm"
        >
          <span>Voir mes interventions</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Facturé (TTC)</p>
          <p className="text-xl font-black text-slate-900 mt-1.5">{formatFcfa(totalBilled)}</p>
          <p className="text-[11px] text-slate-400 mt-1">{invoices.length} facture(s) générée(s)</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Montant Réglé</p>
          <p className="text-xl font-black text-emerald-700 mt-1.5">{formatFcfa(totalPaid)}</p>
          <p className="text-[11px] text-emerald-600 mt-1">Justificatifs acquittés</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Factures en Attente</p>
          <p className="text-xl font-black text-amber-600 mt-1.5">{pendingCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Règlement en cours ou à effectuer</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">TVA Incluse (18%)</p>
          <p className="text-xl font-black text-[#0E3864] mt-1.5">{formatFcfa(totalTva)}</p>
          <p className="text-[11px] text-slate-400 mt-1">Conformité DGI Bénin</p>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
            {[
              { id: 'all', label: 'Toutes' },
              { id: 'paid', label: 'Payées' },
              { id: 'pending', label: 'En attente' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-[#0E3864] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="N° facture, commande, prestation..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:border-[#FD6D00]"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#FD6D00]" />
            <span>Chargement de vos factures...</span>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Aucune facture disponible</p>
            <p className="text-xs text-slate-400">
              Vos factures apparaissent automatiquement dès la création et le règlement de vos interventions.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-bold">Facture / Date</th>
                  <th className="py-3.5 px-4 font-bold">Prestation &amp; Intervenant</th>
                  <th className="py-3.5 px-4 font-bold">Statut</th>
                  <th className="py-3.5 px-4 font-bold text-right">Montant HT</th>
                  <th className="py-3.5 px-4 font-bold text-right">Total TTC</th>
                  <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.invoiceNumber} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</p>
                      <p className="text-[11px] text-slate-400">
                        {inv.issuedDateLabel} • #{inv.orderRef}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{inv.items[0]?.label}</p>
                      <p className="text-[11px] text-slate-500">{inv.artisan.name}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      {inv.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Payée
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                          <Clock className="w-3.5 h-3.5" /> En attente
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-600">
                      {formatFcfa(inv.totalHt)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-slate-900">
                      {formatFcfa(inv.totalTtc)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewInvoice(inv)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Aperçu</span>
                        </button>
                        <button
                          type="button"
                          disabled={downloadingId === inv.invoiceNumber}
                          onClick={() => handleDownload(inv)}
                          className="px-3 py-1.5 rounded-lg bg-[#FD6D00] hover:bg-orange-600 text-white font-bold text-[11px] inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                        >
                          {downloadingId === inv.invoiceNumber ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Aperçu Facture */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="bg-[#0E3864] text-white p-6 flex items-start justify-between border-b-4 border-[#FD6D00]">
              <div>
                <div className="flex items-center gap-2 text-orange-300 text-xs font-bold uppercase tracking-wider">
                  <Building2 className="w-4 h-4" />
                  <span>GoRéparr Bénin — Facture Client</span>
                </div>
                <h2 className="text-xl font-black font-heading mt-1">{previewInvoice.invoiceNumber}</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Émise le {previewInvoice.issuedDateLabel} • Commande #{previewInvoice.orderRef}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#FD6D00] tracking-wider">Facturé à</p>
                  <p className="font-bold text-slate-900 text-sm">{previewInvoice.client.name}</p>
                  <p className="text-slate-600">{previewInvoice.client.contact}</p>
                  <p className="text-slate-500">{previewInvoice.client.address}</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#0E3864] tracking-wider">Prestataire &amp; Règlement</p>
                  <p className="font-bold text-slate-900 text-sm">{previewInvoice.artisan.name}</p>
                  <p className="text-slate-600">{previewInvoice.paymentMethod}</p>
                  <p className="font-mono text-[11px] text-slate-500">Réf : {previewInvoice.paymentRef}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-4 font-bold">Prestation</th>
                      <th className="py-2.5 px-4 font-bold text-right">HT</th>
                      <th className="py-2.5 px-4 font-bold text-right">TTC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewInvoice.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{item.label}</p>
                          <p className="text-[11px] text-slate-500">{item.description}</p>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-700">{formatFcfa(item.unitPriceHt)}</td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">{formatFcfa(item.totalTtc)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Facturation conforme SYSCOHADA Révisé &amp; TVA Bénin (18%).</span>
                </div>
                <div className="w-full sm:w-64 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Sous-total HT</span>
                    <span className="font-bold">{formatFcfa(previewInvoice.totalHt)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>TVA (18%)</span>
                    <span className="font-bold">{formatFcfa(previewInvoice.tvaAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-[#0E3864] pt-2 border-t border-slate-200">
                    <span>Total TTC</span>
                    <span>{formatFcfa(previewInvoice.totalTtc)}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(previewInvoice)}
                  className="px-5 py-2 rounded-xl bg-[#FD6D00] hover:bg-orange-600 text-white font-bold inline-flex items-center gap-2 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Télécharger le PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
