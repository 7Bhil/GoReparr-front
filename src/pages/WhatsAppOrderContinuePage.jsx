import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  MessageCircle,
  MapPin,
  ShieldCheck,
  Star,
  Clock,
  KeyRound,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mic,
  Image as ImageIcon,
  ArrowRight,
  Wrench,
} from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/ui/SEOHead'
import { api } from '@/services/api'
import { siteConfig } from '@/config/siteConfig'
import { downloadInvoicePdf } from '@/services/invoices'

function parseDraftFromQuery(searchParams) {
  const service = searchParams.get('service') || ''
  const domain = searchParams.get('domain') || ''
  const city = searchParams.get('city') || ''
  const neighborhood = searchParams.get('neighborhood') || ''
  const address = searchParams.get('address') || ''
  const lat = searchParams.get('lat')
  const lng = searchParams.get('lng')
  const travelFee = searchParams.get('travel_fee')
  const orderId = searchParams.get('order_id') || ''
  const orderRef = searchParams.get('order_ref') || ''
  const photoUrl = searchParams.get('photo_url') || ''
  const audioUrl = searchParams.get('audio_url') || ''
  const artisanName = searchParams.get('artisan_name') || ''
  const artisanRating = searchParams.get('artisan_rating') || ''
  const artisanPhoto = searchParams.get('artisan_photo') || ''
  const etaMinutes = searchParams.get('eta_minutes') || ''

  if (!service && !orderId && !orderRef && !city) return null

  return {
    order_id: orderId || null,
    order_ref: orderRef || null,
    service_name: service || 'Intervention GoRéparr',
    domain: domain || 'Dépannage',
    city: city || 'Cotonou',
    neighborhood: neighborhood || '',
    full_address: address || [neighborhood, city].filter(Boolean).join(', '),
    latitude: lat !== null && lat !== '' ? Number(lat) : null,
    longitude: lng !== null && lng !== '' ? Number(lng) : null,
    travel_fee: travelFee !== null && travelFee !== '' ? Number(travelFee) : null,
    photo_url: photoUrl || null,
    audio_url: audioUrl || null,
    status: searchParams.get('status') || 'en_cours',
    artisan: artisanName
      ? {
          name: artisanName,
          photo_url: artisanPhoto || null,
          rating: artisanRating ? Number(artisanRating) : null,
          eta_minutes: etaMinutes ? Number(etaMinutes) : 35,
          specialty: domain || 'Artisan certifié GoRéparr',
        }
      : null,
  }
}

export default function WhatsAppOrderContinuePage() {
  const { token, id: orderIdParam } = useParams()
  const [searchParams] = useSearchParams()

  const [sessionData, setSessionData] = useState(() => parseDraftFromQuery(searchParams))
  const [loading, setLoading] = useState(() => Boolean(token || orderIdParam))
  const [loadError, setLoadError] = useState('')

  const [otp, setOtp] = useState('')
  const [otpSubmitting, setOtpSubmitting] = useState(false)
  const [otpError, setOtpError] = useState('')
  const [otpConfirmed, setOtpConfirmed] = useState(false)
  const [warrantyReceipt, setWarrantyReceipt] = useState(null)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  useEffect(() => {
    if (!token && !orderIdParam) {
      setLoading(false)
      return undefined
    }
    let active = true
    setLoading(true)
    setLoadError('')

    const endpoint = token
      ? `/whatsapp/sessions/${encodeURIComponent(token)}`
      : `/orders/${encodeURIComponent(orderIdParam)}`

    api
      .get(endpoint, { retries: 1 })
      .then((res) => {
        if (!active) return
        const payload = res?.order || res?.data || res?.session || res
        if (payload && typeof payload === 'object') {
          setSessionData({
            ...payload,
            order_id: payload.order_id ?? payload.id ?? orderIdParam ?? null,
          })
          if (payload.otp_verified || payload.status === 'cloturee' || payload.status === 'terminee') {
            setOtpConfirmed(true)
          }
        }
      })
      .catch((err) => {
        if (!active) return
        const queryFallback = parseDraftFromQuery(searchParams)
        if (queryFallback) {
          setSessionData(queryFallback)
        } else {
          setLoadError(
            err?.message ||
              "Commande ou lien WhatsApp introuvable / expiré. Veuillez vérifier le lien ou vous connecter."
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [token, orderIdParam, searchParams])

  const handleOtpSubmit = async (e) => {
    e.preventDefault()
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 4)
    if (cleanOtp.length !== 4) {
      setOtpError('Veuillez saisir le code OTP à 4 chiffres communiqué pour clôturer l’intervention.')
      return
    }
    const targetOrderId = sessionData?.order_id || sessionData?.id || token
    if (!targetOrderId) {
      setOtpError('Référence de commande introuvable pour la clôture OTP.')
      return
    }

    setOtpSubmitting(true)
    setOtpError('')
    try {
      const res = await api.post(`/orders/${encodeURIComponent(targetOrderId)}/confirm-otp`, {
        otp: cleanOtp,
        ...(token ? { whatsapp_token: token } : {}),
      })
      const confirmed = res?.verified === true || res?.success === true || res?.status === 'cloturee'
      if (!confirmed) {
        setOtpError(res?.message || 'Code OTP non reconnu par le serveur.')
        return
      }
      setOtpConfirmed(true)
      setWarrantyReceipt(res?.receipt || res?.invoice || { order_id: targetOrderId, warranty_days: 30 })
    } catch (err) {
      setOtpError(err?.message || 'Code OTP invalide ou expiré. Veuillez réessayer.')
    } finally {
      setOtpSubmitting(false)
    }
  }

  const handleDownloadWarrantyReceipt = async () => {
    const targetOrderId = warrantyReceipt?.invoice_id || sessionData?.invoice_id || sessionData?.order_id || sessionData?.id
    if (!targetOrderId) return
    setDownloadingPdf(true)
    try {
      await downloadInvoicePdf({
        id: targetOrderId,
        order_ref: sessionData?.order_ref || `GR-${targetOrderId}`,
        service_name: sessionData?.service_name || 'Intervention GoRéparr',
        amount: sessionData?.server_price ?? sessionData?.travel_fee ?? 0,
        status: 'paid',
      })
    } finally {
      setDownloadingPdf(false)
    }
  }

  const artisan = sessionData?.artisan || null
  const etaMinutes = artisan?.eta_minutes != null ? Math.min(59, Math.max(5, Number(artisan.eta_minutes) || 35)) : 35
  const resumeOrderHref = sessionData?.service_name
    ? `/dashboard/order?service=${encodeURIComponent(sessionData.service_name)}`
    : '/dashboard/order'

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <SEOHead
        title="Reprise Commande WhatsApp | GoRéparr Bénin"
        description="Reprenez votre intervention GoRéparr initiée sur WhatsApp Business, consultez la fiche artisan et clôturez par code OTP."
      />
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="bg-[#0E3864] text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-extrabold">
              <MessageCircle className="w-3.5 h-3.5" />
              Continuité Bot WhatsApp Business
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Reprise de votre intervention
            </h1>
            <p className="text-xs sm:text-sm text-slate-200">
              Vos informations envoyées sur WhatsApp sont pré-remplies et sécurisées côté serveur.
            </p>
          </div>
          <a
            href={siteConfig.contact.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shrink-0 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Ouvrir WhatsApp</span>
          </a>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#FD6D00] mx-auto" />
            <p className="text-sm font-bold text-slate-700">Chargement de votre session WhatsApp...</p>
          </div>
        ) : loadError ? (
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
            <p className="text-sm font-bold text-slate-900">{loadError}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/dashboard/order"
                className="px-5 py-2.5 rounded-2xl bg-[#FD6D00] text-white text-xs font-extrabold"
              >
                Nouvelle demande sur la Web App
              </Link>
              <a
                href={siteConfig.contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold"
              >
                Relancer via WhatsApp
              </a>
            </div>
          </div>
        ) : !sessionData ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4">
            <MessageCircle className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-lg font-black text-slate-900">Aucune session WhatsApp active dans ce lien</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Démarrez directement une commande sur WhatsApp ou sur la Web App GoRéparr.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={siteConfig.contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold"
              >
                <MessageCircle className="w-4 h-4" />
                Commander via WhatsApp
              </a>
              <Link
                to="/dashboard/order"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0E3864] text-white text-xs font-extrabold"
              >
                Commander sur la Web App
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Résumé pré-rempli + diagnostic */}
            <section className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase text-[#FD6D00]">
                    {sessionData.order_ref || 'Demande pré-remplie WhatsApp'}
                  </span>
                  <h2 className="text-xl font-black text-slate-900 mt-0.5 flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-[#0E3864]" />
                    {sessionData.service_name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">Métier : {sessionData.domain}</p>
                </div>
                {sessionData.travel_fee !== null && sessionData.travel_fee !== undefined && (
                  <div className="text-right shrink-0 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2">
                    <span className="block text-[10px] font-bold uppercase text-slate-500">
                      Forfait déplacement
                    </span>
                    <span className="text-sm font-black text-[#0E3864]">
                      {Number(sessionData.travel_fee).toLocaleString('fr-FR')} FCFA
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <MapPin className="w-4 h-4 text-[#FD6D00] shrink-0" />
                  <span>{sessionData.full_address || `${sessionData.neighborhood || ''} ${sessionData.city || 'Cotonou'}`.trim()}</span>
                </div>
                {Number.isFinite(sessionData.latitude) && Number.isFinite(sessionData.longitude) && (
                  <p className="text-[11px] font-mono text-slate-500 pl-6">
                    GPS vérifié : {sessionData.latitude.toFixed(5)}° N, {sessionData.longitude.toFixed(5)}° E
                  </p>
                )}
              </div>

              {(sessionData.photo_url || sessionData.audio_url) && (
                <div className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Diagnostic transmis depuis WhatsApp
                  </h3>
                  {sessionData.photo_url && (
                    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                      <div className="px-3 py-1.5 bg-white border-b border-slate-200 text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#0E3864]" /> Photo diagnostic
                      </div>
                      <img
                        src={sessionData.photo_url}
                        alt="Diagnostic client WhatsApp"
                        className="w-full max-h-56 object-cover"
                      />
                    </div>
                  )}
                  {sessionData.audio_url && (
                    <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                      <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Mic className="w-3.5 h-3.5 text-emerald-600" /> Note vocale diagnostic
                      </div>
                      <audio controls src={sessionData.audio_url} className="w-full h-9" />
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to={resumeOrderHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs transition-colors"
                >
                  <span>Compléter / Modifier la demande</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </section>

            {/* Fiche identité artisan + Clôture OTP 4 chiffres */}
            <aside className="lg:col-span-2 space-y-5">
              {artisan && (
                <div
                  data-testid="whatsapp-artisan-card"
                  className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Fiche d&apos;identité numérique
                    </span>
                    <span className="text-xs font-black text-[#FD6D00] inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> ETA {etaMinutes} min
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    {artisan.photo_url ? (
                      <img
                        src={artisan.photo_url}
                        alt={artisan.name}
                        className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-[#0E3864] text-white font-black text-lg flex items-center justify-center">
                        {String(artisan.name || 'A').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="font-black text-slate-900 text-base">{artisan.name}</h3>
                      <p className="text-xs text-slate-500">{artisan.specialty || sessionData.domain}</p>
                      {artisan.rating !== null && artisan.rating !== undefined && (
                        <div className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-600 mt-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{Number(artisan.rating).toFixed(1)} / 5</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#FD6D00]" />
                  <h3 className="font-black text-slate-900 text-sm">
                    Clôture par code OTP (4 chiffres)
                  </h3>
                </div>

                {otpConfirmed ? (
                  <div data-testid="otp-confirmed-box" className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        Intervention clôturée avec succès ! Votre garantie GoRéparr est activée.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadWarrantyReceipt}
                      disabled={downloadingPdf}
                      className="w-full py-3 px-4 rounded-2xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {downloadingPdf ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>Télécharger le reçu PDF de garantie</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleOtpSubmit} className="space-y-3">
                    <p className="text-xs text-slate-500 leading-relaxed">
                      À la fin des travaux, saisissez le code OTP à 4 chiffres pour valider la clôture et débloquer votre reçu de garantie.
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={otp}
                      onChange={(e) => {
                        setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))
                        setOtpError('')
                      }}
                      placeholder="Ex: 4829"
                      aria-label="Code OTP de clôture à 4 chiffres"
                      className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-center text-lg font-mono font-black tracking-[0.4em] text-slate-900 focus:outline-none focus:border-[#FD6D00]"
                    />
                    {otpError && (
                      <p role="alert" className="text-xs font-bold text-red-600">
                        {otpError}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={otpSubmitting}
                      className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {otpSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>Valider la clôture OTP</span>
                    </button>
                  </form>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
