import { useState, useEffect, useMemo } from 'react'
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
  ArrowRight,
  Gift,
  Copy,
  Check,
  Ticket
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { fetchClientInvoices, downloadInvoicePdf } from '@/services/invoices'
import {
  computeMonthlyLoyaltyStatus,
  extractServerUsedVoucherCodes,
  getLocallyUsedVouchers,
  MONTHLY_LOYALTY_TARGET
} from '@/services/loyalty'
import OrderQrPass from '@/components/ui/OrderQrPass'
import { formatFcfa } from '@/utils/invoicePdf'
import logoImg from '@/assets/logo sans bg.png'

export default function DashboardInvoices() {
  const { user } = useAuth()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all') // all | paid | pending
  const [searchQuery, setSearchQuery] = useState('')
  const [previewInvoice, setPreviewInvoice] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [copiedCode, setCopiedCode] = useState('')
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

  const loyalty = useMemo(() => {
    const usedCodes = Array.from(
      new Set([...extractServerUsedVoucherCodes(invoices), ...getLocallyUsedVouchers(user?.id)])
    )
    return computeMonthlyLoyaltyStatus(invoices, { usedCodes })
  }, [invoices, user?.id])

  const handleDownload = async (invoice) => {
    setDownloadingId(invoice.invoiceNumber)
    try {
      const { filename } = await downloadInvoicePdf(invoice, user)
      const label = invoice.documentType === 'proforma' ? 'Proforma' : 'Facture'
      setToast(`${label} ${filename} téléchargé avec filigrane GoRéparr.`)
      setTimeout(() => setToast(null), 4000)
    } catch (err) {
      setToast(err?.message || 'Impossible de générer le document PDF.')
      setTimeout(() => setToast(null), 4000)
    } finally {
      setDownloadingId(null)
    }
  }

  const handleCopyVoucher = async (code) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code)
      }
      setCopiedCode(code)
      setToast(`Code fidélité ${code} copié.`)
      setTimeout(() => {
        setCopiedCode('')
        setToast(null)
      }, 2800)
    } catch {
      setCopiedCode(code)
      setTimeout(() => setCopiedCode(''), 2000)
    }
  }

  const filteredInvoices = invoices.filter((inv) => {
    const matchesStatus = statusFilter === 'all' ? true : inv.status === statusFilter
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
            <span>Mes Factures, Proformas &amp; Fidélité</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Proforma disponible avant paiement, puis facture officielle acquittée avec filigrane GoRéparr dès confirmation du règlement (sans envoi automatique mail/WhatsApp).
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

      {/* Programme Fidélité 10 commandes / mois -> Bons de réduction */}
      <section className="rounded-3xl bg-[#0E3864] text-white p-5 sm:p-6 border border-[#1B4B7E] border-l-[6px] border-l-[#FD6D00] shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 flex-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-extrabold text-[#FFBE8A] uppercase tracking-wider font-heading">
              <Gift className="w-3.5 h-3.5 text-[#FD6D00]" />
              <span>Fidélité GoRéparr • {loyalty.monthLabel}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black font-heading text-white leading-tight">
              {loyalty.activeVouchers.length > 0
                ? `Bravo ! Vous avez ${loyalty.activeVouchers.length} bon(s) de réduction -${loyalty.discountPercent}% actif(s)`
                : `Plus que ${loyalty.remainingForNextVoucher} commande(s) ce mois-ci pour gagner -${loyalty.discountPercent}%`}
            </h2>
            <p className="text-xs text-white/75 max-w-2xl leading-relaxed">
              Dès {MONTHLY_LOYALTY_TARGET} commandes réglées sur le mois (compteur synchronisé avec votre compte sur tous vos appareils), un bon de réduction fidélité de{' '}
              <strong className="text-white">-{loyalty.discountPercent}%</strong> (jusqu&apos;à{' '}
              {formatFcfa(loyalty.maxDiscountFcfa)}, valable 30 jours) est débloqué automatiquement et applicable avant paiement.
            </p>

            {/* Barre de progression 10 commandes / mois */}
            <div className="pt-1 max-w-md space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                <span className="text-white/90">
                  {loyalty.monthlyOrderCount} commande(s) réglée(s) ce mois-ci
                </span>
                <span className="text-[#FFBE8A]">
                  {loyalty.progressInCycle} / {loyalty.targetPerMonth}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FD6D00] transition-all duration-300"
                  style={{ width: `${loyalty.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Liste des bons actifs ou incitation commande */}
          <div className="lg:w-80 shrink-0">
            {loyalty.activeVouchers.length > 0 ? (
              <div className="space-y-2.5">
                {loyalty.activeVouchers.map((voucher) => (
                  <div
                    key={voucher.code}
                    className="rounded-2xl bg-white/10 border border-white/20 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Ticket className="w-4 h-4 text-[#FD6D00] shrink-0" />
                        <span className="font-mono font-black text-sm text-white truncate">
                          {voucher.code}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-[10px] font-extrabold">
                        -{voucher.discountPercent}%
                      </span>
                    </div>
                    <p className="text-[11px] text-white/75">
                      Valable jusqu&apos;au {voucher.expiresLabel} • Usage unique
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyVoucher(voucher.code)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold transition-colors"
                      >
                        {copiedCode === voucher.code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Copié</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copier</span>
                          </>
                        )}
                      </button>
                      <Link
                        to={`/dashboard/order?coupon=${encodeURIComponent(voucher.code)}`}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white text-[11px] font-extrabold transition-colors"
                      >
                        <span>Utiliser</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-white/10 border border-white/15 p-4 space-y-2.5">
                <p className="text-xs font-extrabold text-white font-heading">
                  Comment débloquer un bon ?
                </p>
                <p className="text-[11px] text-white/75 leading-relaxed">
                  Chaque commande payée dans le mois fait avancer votre compteur. À la 10e, votre code promo apparaît ici instantanément.
                </p>
                <Link
                  to="/dashboard/order"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white text-xs font-extrabold transition-colors"
                >
                  <span>Commander un artisan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Total Facturé (TTC)
          </p>
          <p className="text-xl font-black text-slate-900 mt-1.5 tabular-nums">
            {formatFcfa(totalBilled)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">{invoices.length} document(s) généré(s)</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Factures Acquittées
          </p>
          <p className="text-xl font-black text-emerald-700 mt-1.5 tabular-nums">
            {formatFcfa(totalPaid)}
          </p>
          <p className="text-[11px] text-emerald-600 mt-1">Émises après paiement confirmé</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Proformas en Attente
          </p>
          <p className="text-xl font-black text-amber-600 mt-1.5 tabular-nums">{pendingCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Avant règlement définitif</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            TVA Incluse (18%)
          </p>
          <p className="text-xl font-black text-[#0E3864] mt-1.5 tabular-nums">
            {formatFcfa(totalTva)}
          </p>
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
              { id: 'pending', label: 'Proforma / En attente' }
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
              placeholder="N° facture, proforma, prestation..."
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
            <p className="text-sm font-bold text-slate-700">Aucun document disponible</p>
            <p className="text-xs text-slate-400">
              Vos proformas (avant paiement) et factures officielles acquittées (après paiement) apparaissent automatiquement ici.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <th className="py-3.5 px-4 font-bold">Document / Date</th>
                  <th className="py-3.5 px-4 font-bold">Prestation &amp; Intervenant</th>
                  <th className="py-3.5 px-4 font-bold">Étape / Statut</th>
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
                      {inv.discountAmount > 0 && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <Ticket className="w-3 h-3" />
                          Remise {inv.couponCode || 'Fidélité'} (-{formatFcfa(inv.discountAmount)})
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {inv.status === 'paid' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Payée (Facture)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                          <Clock className="w-3.5 h-3.5" /> Proforma (Avant paiement)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-600 tabular-nums">
                      {formatFcfa(inv.totalHt)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-slate-900 tabular-nums">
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

      {/* Modal Aperçu Facture / Proforma avec Filigrane Logo GoRéparr */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="bg-[#0E3864] text-white p-6 flex items-start justify-between border-b-4 border-[#FD6D00]">
              <div>
                <div className="flex items-center gap-2 text-orange-300 text-xs font-bold uppercase tracking-wider">
                  <Building2 className="w-4 h-4" />
                  <span>
                    GoRéparr Bénin —{' '}
                    {previewInvoice.status === 'paid' ? 'Facture Client Acquittée' : 'Facture Proforma'}
                  </span>
                </div>
                <h2 className="text-xl font-black font-heading mt-1">
                  {previewInvoice.invoiceNumber}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Émise le {previewInvoice.issuedDateLabel} • Commande #{previewInvoice.orderRef}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                aria-label="Fermer l'aperçu"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Corps de la facture avec Filigrane Logo GoRéparr centré */}
            <div className="relative p-6 space-y-6 text-xs overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-center -rotate-12 opacity-[0.06]"
              >
                <img src={logoImg} alt="" className="w-56 h-auto object-contain" />
                <span className="mt-2 text-2xl font-black tracking-[0.22em] text-[#0E3864] font-heading uppercase">
                  {previewInvoice.status === 'paid' ? 'GORÉPARR • PAYÉE' : 'GORÉPARR • PROFORMA'}
                </span>
              </div>

              <div className="relative z-10 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-[#FD6D00] tracking-wider">
                      Facturé à
                    </p>
                    <p className="font-bold text-slate-900 text-sm">{previewInvoice.client.name}</p>
                    <p className="text-slate-600">{previewInvoice.client.contact}</p>
                    <p className="text-slate-500">{previewInvoice.client.address}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-[#0E3864] tracking-wider">
                      Prestataire &amp; Règlement
                    </p>
                    <p className="font-bold text-slate-900 text-sm">{previewInvoice.artisan.name}</p>
                    <p className="text-slate-600">{previewInvoice.paymentMethod}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      Réf : {previewInvoice.paymentRef}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white/90">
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
                          <td className="py-3 px-4 text-right text-slate-700 tabular-nums">
                            {formatFcfa(item.unitPriceHt)}
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums">
                            {formatFcfa(item.totalTtc)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-2">
                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 font-black text-[11px] uppercase tracking-wider font-heading ${
                        previewInvoice.status === 'paid'
                          ? 'border-emerald-600 text-emerald-700 bg-emerald-50/90'
                          : 'border-amber-600 text-amber-700 bg-amber-50/90'
                      }`}
                    >
                      {previewInvoice.status === 'paid' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Facture acquittée</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>Proforma avant paiement</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Filigrane officiel GoRéparr inclus dans le PDF • Conforme SYSCOHADA &amp; TVA Bénin (18%).
                      </span>
                    </div>
                  </div>

                  <div className="w-full sm:w-68 p-4 rounded-2xl bg-slate-50/95 border border-slate-200 space-y-2 tabular-nums">
                    {previewInvoice.discountAmount > 0 && (
                      <>
                        <div className="flex justify-between text-slate-500">
                          <span>Montant initial</span>
                          <span className="line-through">{formatFcfa(previewInvoice.grossTtc)}</span>
                        </div>
                        <div className="flex justify-between text-emerald-700 font-bold">
                          <span>Remise {previewInvoice.couponCode || 'Fidélité'}</span>
                          <span>- {formatFcfa(previewInvoice.discountAmount)}</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>Sous-total HT</span>
                      <span className="font-bold">{formatFcfa(previewInvoice.totalHt)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>TVA (18%)</span>
                      <span className="font-bold">{formatFcfa(previewInvoice.tvaAmount)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-black text-[#0E3864] pt-2 border-t border-slate-200">
                      <span>Net à payer (TTC)</span>
                      <span>{formatFcfa(previewInvoice.totalTtc)}</span>
                    </div>
                  </div>
                </div>

                <OrderQrPass
                  orderRef={previewInvoice.orderRef}
                  clientName={previewInvoice.client?.name}
                  mode="client"
                />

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
                    <span>
                      {previewInvoice.status === 'paid'
                        ? 'Télécharger la Facture PDF'
                        : 'Télécharger le Proforma PDF'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
