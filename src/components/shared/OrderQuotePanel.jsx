import { useState, useEffect, useCallback } from 'react'
import {
  FileText,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  XCircle,
  Camera,
  Zap,
  Loader2,
  AlertCircle,
  X,
  Phone,
} from 'lucide-react'
import { api } from '@/services/api'
import {
  evaluateSasPayVerification,
  isValidSasPayCheckoutUrl,
  sendSasPayUSSDPush,
  verifySasPayTransaction,
} from '@/services/saspay'

function normalizeQuote(raw, idx) {
  const items = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.lines) ? raw.lines : [])
  const computed = items.reduce((s, item) => s + Number(item.quantity || 1) * Number(item.unit_price || item.price || 0), 0)
  const rawStatus = String(raw.status || 'pending').toLowerCase().trim()
  const resolvedStatus =
    raw.paid_at || rawStatus === 'paid'
      ? 'paid'
      : rawStatus === 'pending_payment' || rawStatus === 'payment_pending'
      ? 'pending_payment'
      : rawStatus
  return {
    id: raw.id ?? `Q-${idx + 1}`,
    status: resolvedStatus,
    paidAt: raw.paid_at || null,
    totalAmount: Number(raw.total_amount ?? raw.amount ?? computed),
    note: raw.note || raw.description || '',
    items,
    createdAt: raw.created_at || null,
  }
}

function normalizePhoto(raw, idx) {
  const stage = String(raw.stage || raw.phase || raw.type || 'before').toLowerCase()
  const signedOrPublicUrl = raw.signed_url || raw.temporary_url || raw.url || raw.photo_url || ''
  return {
    id: raw.id ?? `P-${idx + 1}`,
    stage: stage.includes('after') || stage.includes('apres') ? 'after' : 'before',
    url: signedOrPublicUrl,
    expiresAt: raw.expires_at || raw.url_expires_at || null,
    caption: raw.caption || '',
  }
}

const QUOTE_STATUS_BADGES = {
  paid: { label: 'Payé & Confirmé', cls: 'bg-emerald-100 text-emerald-800' },
  pending_payment: { label: 'Paiement en attente de confirmation', cls: 'bg-indigo-100 text-indigo-800' },
  approved: { label: 'Approuvé (En attente de règlement)', cls: 'bg-sky-100 text-sky-800' },
  rejected: { label: 'Refusé', cls: 'bg-red-100 text-red-700' },
  pending: { label: 'En attente de validation', cls: 'bg-amber-100 text-amber-800' },
}

export default function OrderQuotePanel({
  orderId,
  orderRef,
  role = 'client',
  user,
  onClose,
  onOrderUpdated,
}) {
  const [quotes, setQuotes] = useState([])
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState(null)

  // Artisan quote builder state
  const [items, setItems] = useState([{ label: '', quantity: 1, unit_price: '' }])
  const [note, setNote] = useState('')
  const [submittingQuote, setSubmittingQuote] = useState(false)

  // Artisan before/after photo upload state
  const [photoStage, setPhotoStage] = useState('before')
  const [photoFile, setPhotoFile] = useState(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  // Client SasPay complementary quote payment state
  const [payingQuote, setPayingQuote] = useState(null)
  const [saspayPhone, setSaspayPhone] = useState(user?.phone || user?.telephone || '')
  const [saspayNetwork, setSaspayNetwork] = useState('MTN')
  const [saspayStep, setSaspayStep] = useState('input') // input | pushing | waiting_pin | verified
  const [saspayTxRef, setSaspayTxRef] = useState('')
  const [initiatingServerPayId, setInitiatingServerPayId] = useState(null)

  const handlePayApprovedQuoteViaServer = async (quote) => {
    if (!quote?.id || initiatingServerPayId) return
    setInitiatingServerPayId(quote.id)
    setFeedback(null)
    try {
      const res = await api.post(`/orders/${orderId}/quotes/${quote.id}/pay`, {
        phone: saspayPhone || user?.phone || user?.telephone || '',
        network: saspayNetwork,
      })
      // #103 : Une réponse 200 d'initiation ne signifie JAMAIS « Payé » tant que le webhook n'a pas confirmé
      const isWebhookConfirmed =
        res?.paid_at ||
        String(res?.status || res?.quote?.status || '').toLowerCase() === 'paid'

      setQuotes((prev) =>
        prev.map((q) =>
          q.id === quote.id
            ? { ...q, status: isWebhookConfirmed ? 'paid' : 'pending_payment' }
            : q
        )
      )
      setFeedback({
        type: isWebhookConfirmed ? 'success' : 'pending',
        message: isWebhookConfirmed
          ? 'Paiement du devis confirmé par le serveur !'
          : (res?.message || 'Paiement en attente de confirmation (webhook SasPay). Ne quittez pas ou rafraîchissez dans quelques secondes.'),
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Erreur lors du lancement du paiement du devis. Veuillez réessayer.',
      })
    } finally {
      setInitiatingServerPayId(null)
    }
  }

  const loadData = useCallback(async () => {
    if (!orderId) return
    setLoading(true)
    try {
      const res = await api.get(`/orders/${orderId}/quotes`)
      const rawQuotes = Array.isArray(res) ? res : (res?.quotes || res?.data || [])
      const rawPhotos = Array.isArray(res?.photos) ? res.photos : []
      setQuotes(rawQuotes.map(normalizeQuote))
      setPhotos(rawPhotos.map(normalizePhoto).filter((p) => p.url))
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Impossible de charger les devis et photos.' })
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    loadData()
  }, [loadData])

  const addLine = () => {
    setItems((prev) => [...prev, { label: '', quantity: 1, unit_price: '' }])
  }

  const removeLine = (index) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev))
  }

  const updateLine = (index, field, value) => {
    setItems((prev) => prev.map((line, idx) => (idx === index ? { ...line, [field]: value } : line)))
  }

  const draftEstimatedTotal = items.reduce(
    (sum, item) => sum + Math.max(1, Number(item.quantity || 1)) * Math.max(0, Number(item.unit_price || 0)),
    0
  )

  const handleSubmitQuote = async (e) => {
    e.preventDefault()
    const validItems = items
      .filter((i) => i.label.trim() && Number(i.unit_price) > 0)
      .map((i) => ({
        label: i.label.trim(),
        quantity: Math.max(1, Number(i.quantity || 1)),
        unit_price: Number(i.unit_price),
      }))
    if (validItems.length === 0) {
      setFeedback({ type: 'error', message: 'Ajoutez au moins une ligne de devis avec un montant valide.' })
      return
    }

    setSubmittingQuote(true)
    setFeedback(null)
    try {
      await api.post(`/orders/${orderId}/quotes`, {
        items: validItems,
        note: note.trim(),
      })
      setItems([{ label: '', quantity: 1, unit_price: '' }])
      setNote('')
      setFeedback({ type: 'success', message: 'Devis complémentaire envoyé au client pour validation.' })
      await loadData()
      onOrderUpdated?.()
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Erreur lors de la création du devis.' })
    } finally {
      setSubmittingQuote(false)
    }
  }

  const handleUploadPhoto = async (e) => {
    e.preventDefault()
    if (!photoFile) return
    setUploadingPhoto(true)
    setFeedback(null)
    try {
      const formData = new FormData()
      formData.append('stage', photoStage)
      formData.append('type', photoStage)
      formData.append('photo', photoFile)
      await api.post(`/orders/${orderId}/photos`, formData)
      setPhotoFile(null)
      setFeedback({ type: 'success', message: `Photo "${photoStage === 'before' ? 'Avant' : 'Après'}" enregistrée.` })
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || "Impossible d'envoyer la photo." })
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleRejectQuote = async (quoteId) => {
    setFeedback(null)
    try {
      await api.post(`/orders/${orderId}/quotes/${quoteId}/reject`, {})
      setFeedback({ type: 'success', message: 'Devis complémentaire refusé.' })
      await loadData()
      onOrderUpdated?.()
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Erreur lors du refus du devis.' })
    }
  }

  const triggerQuoteSasPay = async () => {
    if (!payingQuote) return
    setSaspayStep('pushing')
    setFeedback(null)
    try {
      const res = await sendSasPayUSSDPush({
        amount: payingQuote.totalAmount,
        phone: saspayPhone,
        network: saspayNetwork,
        name: user?.name || 'Client GoRéparr',
        email: user?.email || 'client@goreparr.bj',
        orderRef: `${orderRef || orderId}-Q${payingQuote.id}`,
      })
      if (res?.success) {
        const ref = res.transactionId || res.slug || ''
        if (!ref) {
          setSaspayStep('input')
          setFeedback({ type: 'error', message: 'Référence de transaction SasPay manquante.' })
          return
        }
        if (res.checkoutUrl && isValidSasPayCheckoutUrl(res.checkoutUrl)) {
          window.open(res.checkoutUrl, '_blank', 'noopener,noreferrer')
        }
        setSaspayTxRef(ref)
        setSaspayStep('waiting_pin')
      } else {
        setSaspayStep('input')
        setFeedback({ type: 'error', message: res?.message || 'Échec du déclenchement SasPay USSD.' })
      }
    } catch (err) {
      setSaspayStep('input')
      setFeedback({ type: 'error', message: err?.message || 'Erreur SasPay.' })
    }
  }

  const confirmApproveQuotePayment = async () => {
    if (!payingQuote) return
    if (!saspayTxRef) {
      setFeedback({ type: 'error', message: 'Aucune référence de transaction SasPay à vérifier.' })
      return
    }
    setSaspayStep('pushing')
    setFeedback(null)
    try {
      // SÉCURITÉ (#85, #100) : Vérifier obligatoirement le paiement et la concordance stricte côté backend
      const verifyRes = await verifySasPayTransaction(saspayTxRef)
      const verification = evaluateSasPayVerification(verifyRes, {
        expectedOrderRef: `${orderRef || orderId}-Q${payingQuote.id}`,
        expectedAmount: payingQuote.totalAmount,
        expectedTransactionRef: saspayTxRef,
      })

      if (!verification.confirmed) {
        setSaspayStep('waiting_pin')
        setFeedback({
          type: 'error',
          message:
            verification.reason === 'mismatch'
              ? 'Le montant ou la référence SasPay ne correspond pas à ce devis.'
              : 'Paiement SasPay non encore confirmé par le serveur. Validez le PIN USSD puis réessayez.',
        })
        return
      }

      await api.post(`/orders/${orderId}/quotes/${payingQuote.id}/approve`, {
        payment_ref: saspayTxRef,
        network: saspayNetwork,
      })
      setSaspayStep('verified')
      setFeedback({ type: 'success', message: 'Devis complémentaire approuvé et réglé via SasPay !' })
      setTimeout(async () => {
        setPayingQuote(null)
        setSaspayStep('input')
        await loadData()
        onOrderUpdated?.()
      }, 900)
    } catch (err) {
      setSaspayStep('waiting_pin')
      setFeedback({ type: 'error', message: err?.message || 'Impossible de vérifier ou valider le paiement du devis.' })
    }
  }

  const beforePhotos = photos.filter((p) => p.stage === 'before')
  const afterPhotos = photos.filter((p) => p.stage === 'after')

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 text-left max-h-[90vh] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <span className="text-[11px] font-mono font-bold text-orange-600 uppercase">
            Intervention #{orderRef || orderId}
          </span>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 mt-0.5">
            <FileText className="w-5 h-5 text-orange-500" />
            Devis complémentaires & Photos avant/après
          </h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {feedback && (
        <div className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
          feedback.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : feedback.type === 'pending'
            ? 'bg-indigo-50 text-indigo-900 border border-indigo-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Existing Quotes List */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Devis complémentaires enregistrés ({quotes.length})
        </h4>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-orange-500" /> Chargement...
          </div>
        ) : quotes.length === 0 ? (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
            Aucun devis complémentaire pour cette intervention.
          </div>
        ) : (
          quotes.map((q) => {
            const statusMeta = QUOTE_STATUS_BADGES[q.status] || QUOTE_STATUS_BADGES.pending
            return (
            <div key={q.id} data-testid={`quote-card-${q.id}`} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-slate-700">Devis #{q.id}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${statusMeta.cls}`}>
                  {statusMeta.label}
                </span>
              </div>

              {q.items.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-700">
                  {q.items.map((item, idx) => (
                    <li key={idx} className="flex items-center justify-between">
                      <span>{item.label} x{item.quantity || 1}</span>
                      <span className="font-bold">
                        {(Number(item.quantity || 1) * Number(item.unit_price || item.price || 0)).toLocaleString('fr-FR')} FCFA
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {q.note && <p className="text-[11px] text-slate-500 italic">{q.note}</p>}

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Total calculé serveur :</span>
                <span className="text-sm font-black text-slate-900">{q.totalAmount.toLocaleString('fr-FR')} FCFA</span>
              </div>

              {role === 'client' && q.status === 'pending' && (
                <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleRejectQuote(q.id)}
                    className="px-3 py-2 rounded-xl bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Refuser
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayingQuote(q)
                      setSaspayStep('input')
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                  >
                    <Zap className="w-3.5 h-3.5" /> Approuver & Payer via SasPay
                  </button>
                </div>
              )}

              {role === 'client' && q.status === 'approved' && (
                <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={initiatingServerPayId === q.id}
                    onClick={() => handlePayApprovedQuoteViaServer(q)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                  >
                    {initiatingServerPayId === q.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                    <span>Payer ce devis via SasPay</span>
                  </button>
                </div>
              )}

              {role === 'client' && q.status === 'pending_payment' && (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-indigo-800 bg-indigo-50/80 border border-indigo-200 rounded-xl p-2.5">
                  <span className="font-semibold">
                    Paiement en attente de confirmation webhook SasPay...
                  </span>
                  <button
                    type="button"
                    onClick={loadData}
                    className="px-3 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-[11px]"
                  >
                    Actualiser le statut
                  </button>
                </div>
              )}
            </div>
            )
          })
        )}
      </div>

      {/* Inline SasPay complementary quote payment box */}
      {role === 'client' && payingQuote && (
        <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              Règlement SasPay — Devis #{payingQuote.id} ({payingQuote.totalAmount.toLocaleString('fr-FR')} FCFA)
            </h4>
            <button type="button" onClick={() => setPayingQuote(null)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {saspayStep === 'input' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {['MTN', 'Moov', 'Celtis'].map((net) => (
                  <button
                    key={net}
                    type="button"
                    onClick={() => setSaspayNetwork(net)}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      saspayNetwork === net
                        ? 'bg-orange-500 border-orange-400 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {net}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="tel"
                  value={saspayPhone}
                  onChange={(e) => setSaspayPhone(e.target.value)}
                  placeholder="Numéro Mobile Money"
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={triggerQuoteSasPay}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs"
                >
                  Lancer USSD
                </button>
              </div>
            </div>
          )}

          {saspayStep === 'pushing' && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> Traitement SasPay en cours...
            </div>
          )}

          {saspayStep === 'waiting_pin' && (
            <div className="space-y-3 text-xs">
              <p className="text-slate-200">
                Demande USSD envoyée ({saspayNetwork} {saspayPhone}). Confirmez avec votre code PIN sur votre téléphone puis validez ci-dessous.
              </p>
              <button
                type="button"
                onClick={confirmApproveQuotePayment}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs"
              >
                Confirmer l'approbation & le paiement
              </button>
            </div>
          )}

          {saspayStep === 'verified' && (
            <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Devis validé et réglé !
            </p>
          )}
        </div>
      )}

      {/* Artisan Quote Builder Form */}
      {role === 'artisan' && (
        <form onSubmit={handleSubmitQuote} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Nouveau devis complémentaire (pièces & main-d'œuvre)
            </h4>
            <button
              type="button"
              onClick={addLine}
              className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Ligne
            </button>
          </div>

          <div className="space-y-2">
            {items.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  placeholder="Désignation pièce / tâche"
                  value={line.label}
                  onChange={(e) => updateLine(idx, 'label', e.target.value)}
                  className="col-span-6 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Qté"
                  value={line.quantity}
                  onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                  className="col-span-2 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Prix U."
                  value={line.unit_price}
                  onChange={(e) => updateLine(idx, 'unit_price', e.target.value)}
                  className="col-span-3 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeLine(idx)}
                  className="col-span-1 p-2 text-slate-400 hover:text-red-600"
                  aria-label="Supprimer ligne"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Justification technique pour le client (optionnel)"
            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-bold text-slate-600">
              Estimation : <strong className="text-slate-900">{draftEstimatedTotal.toLocaleString('fr-FR')} FCFA</strong>
            </span>
            <button
              type="submit"
              disabled={submittingQuote}
              className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-sm disabled:opacity-50"
            >
              {submittingQuote ? 'Envoi...' : 'Soumettre le devis au client'}
            </button>
          </div>
        </form>
      )}

      {/* Before / After Photos Section */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Camera className="w-4 h-4 text-orange-500" />
          Preuves photographiques Avant / Après
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-[11px] font-extrabold text-slate-700 uppercase block">Avant intervention</span>
            {beforePhotos.length === 0 ? (
              <p className="text-[11px] text-slate-400">Aucune photo avant</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {beforePhotos.map((p) => (
                  <img key={p.id} src={p.url} alt="Photo avant" className="h-20 w-full object-cover rounded-xl border border-slate-200" />
                ))}
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-[11px] font-extrabold text-emerald-700 uppercase block">Après intervention</span>
            {afterPhotos.length === 0 ? (
              <p className="text-[11px] text-slate-400">Aucune photo après</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {afterPhotos.map((p) => (
                  <img key={p.id} src={p.url} alt="Photo après" className="h-20 w-full object-cover rounded-xl border border-slate-200" />
                ))}
              </div>
            )}
          </div>
        </div>

        {role === 'artisan' && (
          <form onSubmit={handleUploadPhoto} className="flex flex-wrap items-center gap-2 pt-2">
            <select
              value={photoStage}
              onChange={(e) => setPhotoStage(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
            >
              <option value="before">Photo Avant</option>
              <option value="after">Photo Après</option>
            </select>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="text-xs flex-1 min-w-0"
            />
            <button
              type="submit"
              disabled={!photoFile || uploadingPhoto}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingPhoto ? 'Upload...' : 'Ajouter photo'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
