import { useEffect, useState } from 'react'
import {
  Globe,
  MapPin,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Download,
  Loader2,
  AlertCircle,
  Camera,
  Video,
  UserCheck,
} from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/ui/SEOHead'
import { api } from '@/services/api'
import { openKkiapayPayment } from '@/services/kkiapay'
import { downloadInvoicePdf } from '@/services/invoices'
import { SERVICES_CATALOG } from '@/data/servicesCatalog'

const DIASPORA_CITIES = ['Cotonou', 'Abomey-Calavi', 'Porto-Novo']
const DIASPORA_COUNTRIES = ['France', 'Canada', 'États-Unis', 'Belgique', 'Suisse', 'Royaume-Uni', 'Autre']
const DIASPORA_CURRENCIES = [
  { code: 'EUR', label: 'Euro (€)', approxRateToXof: 655.957 },
  { code: 'USD', label: 'Dollar US ($)', approxRateToXof: 610 },
  { code: 'CAD', label: 'Dollar CAD ($CA)', approxRateToXof: 445 },
  { code: 'GBP', label: 'Livre (£)', approxRateToXof: 770 },
  { code: 'XOF', label: 'Franc CFA (XOF)', approxRateToXof: 1 },
]

export default function DiasporaPortalPage() {
  const [services, setServices] = useState(SERVICES_CATALOG)
  const [selectedServiceId, setSelectedServiceId] = useState(() => String(SERVICES_CATALOG[0]?.id || ''))

  // Informations commanditaire diaspora & bénéficiaire au Bénin
  const [senderCountry, setSenderCountry] = useState('France')
  const [selectedCurrency, setSelectedCurrency] = useState('EUR')
  const [senderEmail, setSenderEmail] = useState('')
  const [beneficiaryName, setBeneficiaryName] = useState('')
  const [beneficiaryPhone, setBeneficiaryPhone] = useState('')
  const [relationship, setRelationship] = useState('Parent')
  const [city, setCity] = useState('Cotonou')
  const [neighborhood, setNeighborhood] = useState('')
  const [gpsCoords, setGpsCoords] = useState({ lat: '', lng: '' })
  const [description, setDescription] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [paying, setPaying] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [createdOrder, setCreatedOrder] = useState(null)
  const [diasporaReport, setDiasporaReport] = useState(null)
  const [paymentStatus, setPaymentStatus] = useState('idle') // idle | verified | pending | failed
  const [downloadingReceipt, setDownloadingReceipt] = useState(false)

  useEffect(() => {
    let active = true
    api
      .get('/services', { staleTimeMs: 30000 })
      .then((res) => {
        if (!active) return
        const list = res?.data || (Array.isArray(res) ? res : [])
        if (list.length > 0) {
          const normalized = list.map((s) => ({
            ...s,
            numericPrice: s.is_quote_required ? 0 : Math.round(Number(s.base_price) || 0),
          }))
          setServices(normalized)
          setSelectedServiceId(String(normalized[0].id))
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const selectedService =
    services.find((s) => String(s.id) === String(selectedServiceId)) || services[0]

  // Aucun montant libre côté client : uniquement le montant verrouillé serveur (ou indicatif catalogue)
  const serverLockedAmount =
    createdOrder?.financials?.price !== undefined
      ? Number(createdOrder.financials.price)
      : createdOrder?.price !== undefined
      ? Number(createdOrder.price)
      : null

  const handleCreateDiasporaOrder = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (!beneficiaryName.trim() || !beneficiaryPhone.trim()) {
      setErrorMsg('Veuillez renseigner le nom et le téléphone du bénéficiaire au Bénin.')
      return
    }
    if (!neighborhood.trim()) {
      setErrorMsg('Veuillez préciser le quartier ou repère de l’intervention au Bénin.')
      return
    }

    setSubmitting(true)
    try {
      const numericServiceId = Number(selectedService?.id)
      const fullAddress = `${neighborhood.trim()}, ${city}, Bénin`
      const latNum = gpsCoords.lat ? Number(gpsCoords.lat) : undefined
      const lngNum = gpsCoords.lng ? Number(gpsCoords.lng) : undefined
      const payload = {
        mode: 'diaspora',
        is_diaspora: true,
        currency: selectedCurrency,
        sender_country: senderCountry,
        sender_email: senderEmail.trim() || undefined,
        beneficiary_name: beneficiaryName.trim(),
        beneficiary_phone: beneficiaryPhone.trim(),
        beneficiary_address: fullAddress,
        ...(Number.isFinite(latNum) ? { beneficiary_latitude: latNum, latitude: latNum } : {}),
        ...(Number.isFinite(lngNum) ? { beneficiary_longitude: lngNum, longitude: lngNum } : {}),
        beneficiary: {
          name: beneficiaryName.trim(),
          phone: beneficiaryPhone.trim(),
          relationship,
        },
        ...(Number.isInteger(numericServiceId) && numericServiceId > 0
          ? { service_id: numericServiceId }
          : {}),
        service_name: selectedService?.name || 'Intervention GoRéparr',
        domain: selectedService?.domain || 'batiment',
        city,
        neighborhood: neighborhood.trim(),
        full_address: fullAddress,
        description:
          description.trim() ||
          `Commande Diaspora (${senderCountry}) pour ${beneficiaryName.trim()} (${relationship})`,
        scheduled_date: new Date().toISOString().slice(0, 10),
        time_slot: '10:00 - 12:00',
      }
      // Sécurité #92 & #105 : ne JAMAIS transmettre de champ price/amount depuis le client
      const res = await api.post('/orders', payload)
      const order = res?.order || res?.data || res
      setCreatedOrder(order)
      setPaymentStatus('idle')
      if (order?.id) {
        api
          .get(`/orders/${order.id}/diaspora-report`)
          .then((repRes) => {
            if (repRes?.report) setDiasporaReport(repRes.report)
          })
          .catch(() => {})
      }
    } catch (err) {
      setErrorMsg(
        err?.status === 422
          ? (err?.message || 'Erreur de validation devise/montant ou bénéficiaire renvoyée par le serveur (422).')
          : (err?.message || "Impossible d'enregistrer la commande Diaspora pour le moment.")
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handlePayByInternationalCard = async () => {
    if (!createdOrder || serverLockedAmount === null || serverLockedAmount <= 0) return
    setPaying(true)
    setErrorMsg('')
    try {
      const result = await openKkiapayPayment({
        amount: serverLockedAmount,
        orderRef: createdOrder.order_ref || String(createdOrder.id),
        name: beneficiaryName.trim(),
        email: senderEmail.trim(),
        phone: beneficiaryPhone.trim(),
        reason: `GoRéparr Diaspora - ${selectedService?.name || 'Intervention'}`,
      })

      if (result.verified) {
        setPaymentStatus('verified')
      } else if (result.status === 'pending' || result.status === 'verification_required') {
        setPaymentStatus('pending')
        setErrorMsg(result.message || 'Paiement en attente de confirmation serveur.')
      } else {
        setPaymentStatus('failed')
        setErrorMsg(result.message || 'Paiement refusé par la passerelle.')
      }
    } catch (err) {
      setPaymentStatus('failed')
      setErrorMsg(err?.message || 'Le règlement par carte internationale a échoué.')
    } finally {
      setPaying(false)
    }
  }

  const handleDownloadWarrantyReceipt = async () => {
    if (!createdOrder) return
    setDownloadingReceipt(true)
    try {
      if (createdOrder.id) {
        try {
          const blob = await api.getBlob(`/orders/${createdOrder.id}/diaspora-report?format=pdf`)
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `rapport-diaspora-${createdOrder.order_ref || createdOrder.id}.pdf`
          document.body.appendChild(link)
          link.click()
          link.remove()
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          return
        } catch {
          // Fallback reçu PDF facture
        }
      }
      await downloadInvoicePdf({
        id: createdOrder.invoice_id || createdOrder.id,
        order_ref: createdOrder.order_ref || `GR-${createdOrder.id}`,
        service_name: selectedService?.name || 'Intervention Diaspora GoRéparr',
        amount: serverLockedAmount ?? 0,
        status: paymentStatus === 'verified' ? 'paid' : 'pending',
      })
    } finally {
      setDownloadingReceipt(false)
    }
  }

  const beforeMedia = Array.isArray(diasporaReport?.photos?.before)
    ? diasporaReport.photos.before
    : Array.isArray(diasporaReport?.evidence?.before_photos)
    ? diasporaReport.evidence.before_photos
    : Array.isArray(createdOrder?.media?.before)
    ? createdOrder.media.before
    : Array.isArray(createdOrder?.before_photos)
    ? createdOrder.before_photos
    : []
  const afterMedia = Array.isArray(diasporaReport?.photos?.after)
    ? diasporaReport.photos.after
    : Array.isArray(diasporaReport?.evidence?.after_photos)
    ? diasporaReport.evidence.after_photos
    : Array.isArray(createdOrder?.media?.after)
    ? createdOrder.media.after
    : Array.isArray(createdOrder?.after_photos)
    ? createdOrder.after_photos
    : []

  const activeCurrencyMeta =
    DIASPORA_CURRENCIES.find((c) => c.code === selectedCurrency) || DIASPORA_CURRENCIES[0]
  const displayXofAmount =
    serverLockedAmount !== null
      ? serverLockedAmount
      : selectedService?.is_quote_required
      ? 0
      : Number(selectedService?.numericPrice || 0)
  const displayForeignEstimate =
    activeCurrencyMeta.code !== 'XOF' && displayXofAmount > 0
      ? (displayXofAmount / activeCurrencyMeta.approxRateToXof).toFixed(2)
      : null

  const getMediaUrl = (item) =>
    typeof item === 'string'
      ? item
      : item?.signed_url || item?.temporary_url || item?.url || item?.photo_url || ''

  const isVideoItem = (item) => {
    const url = getMediaUrl(item)
    const type = typeof item === 'object' ? item?.type || '' : ''
    return type.startsWith('video') || /\.(mp4|webm|mov)(\?|$)/i.test(url)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <SEOHead
        title="Portail Diaspora | Commander pour un proche au Bénin — GoRéparr"
        description="Depuis la France, le Canada ou les États-Unis, commandez et suivez en photo/vidéo un artisan vérifié pour vos proches à Cotonou, Calavi et Porto-Novo."
      />
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <section className="bg-[#0E3864] text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-extrabold text-amber-300">
            <Globe className="w-3.5 h-3.5" />
            Portail Diaspora • Cotonou • Abomey-Calavi • Porto-Novo
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Commandez une intervention fiable pour vos proches au Bénin
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
            Tarif verrouillé côté serveur, règlement par carte bancaire internationale (Visa / Mastercard) et rapport photo/vidéo Avant / Après garanti.
          </p>
        </section>

        {errorMsg && (
          <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Formulaire Commander pour un proche */}
          <form
            onSubmit={handleCreateDiasporaOrder}
            className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4"
          >
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#FD6D00]" />
              Coordonnées du bénéficiaire sur place
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Votre pays de résidence</label>
                <select
                  value={senderCountry}
                  onChange={(e) => setSenderCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                >
                  {DIASPORA_COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Votre email (reçu & suivi)</label>
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Nom complet du bénéficiaire *</label>
                <input
                  type="text"
                  required
                  value={beneficiaryName}
                  onChange={(e) => setBeneficiaryName(e.target.value)}
                  placeholder="Ex: Maman Akouavi Dossou"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Téléphone Bénin (+229) *</label>
                <input
                  type="tel"
                  required
                  value={beneficiaryPhone}
                  onChange={(e) => setBeneficiaryPhone(e.target.value)}
                  placeholder="01 97 00 11 22"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Lien</label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                >
                  <option value="Parent">Parent</option>
                  <option value="Conjoint">Conjoint(e)</option>
                  <option value="Famille">Famille</option>
                  <option value="Locataire / Bien">Locataire / Bien</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Commune au Bénin *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  aria-label="Commune au Bénin"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                >
                  {DIASPORA_CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Quartier / Repère *</label>
                <input
                  type="text"
                  required
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Haie Vive, près pharmacie"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Prestation du catalogue officiel</label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                aria-label="Prestation du catalogue officiel"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
              >
                {services.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name} — {s.is_quote_required ? 'Sur devis' : `${Number(s.numericPrice || 0).toLocaleString('fr-FR')} FCFA`}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#FD6D00]" /> Latitude GPS (optionnel)
                </label>
                <input
                  type="text"
                  value={gpsCoords.lat}
                  onChange={(e) => setGpsCoords((p) => ({ ...p, lat: e.target.value }))}
                  placeholder="6.37029"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Longitude GPS (optionnel)</label>
                <input
                  type="text"
                  value={gpsCoords.lng}
                  onChange={(e) => setGpsCoords((p) => ({ ...p, lng: e.target.value }))}
                  placeholder="2.39123"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Précisions pour l&apos;artisan</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Décrivez la panne ou les consignes d'accès..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-black text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>Créer la commande Diaspora (montant verrouillé serveur)</span>
            </button>
          </form>

          {/* Paiement Carte Internationale + Suivi Avant/Après */}
          <aside className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#0E3864]" />
                  Règlement Carte Internationale
                </h3>
                <select
                  aria-label="Devise d'affichage"
                  value={selectedCurrency}
                  onChange={(e) => setSelectedCurrency(e.target.value)}
                  className="px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-extrabold text-slate-700"
                >
                  {DIASPORA_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    Montant verrouillé serveur
                  </span>
                  <span>{createdOrder?.order_ref || 'En attente'}</span>
                </div>
                <div data-testid="diaspora-locked-amount" className="text-xl font-black text-amber-300 tabular-nums">
                  {serverLockedAmount !== null
                    ? serverLockedAmount > 0
                      ? `${serverLockedAmount.toLocaleString('fr-FR')} FCFA`
                      : 'Sur devis'
                    : selectedService?.is_quote_required
                    ? 'Sur devis'
                    : `${Number(selectedService?.numericPrice || 0).toLocaleString('fr-FR')} FCFA`}
                </div>
                {displayForeignEstimate && (
                  <p data-testid="diaspora-fx-estimate" className="text-xs font-bold text-sky-300 tabular-nums">
                    ≈ {displayForeignEstimate} {activeCurrencyMeta.code} (équivalence indicative • validation FX serveur)
                  </p>
                )}
                <p className="text-[10px] text-slate-400">
                  Aucun montant libre côté client : le serveur calcule et valide le tarif final et le taux de change.
                </p>
              </div>

              {paymentStatus === 'verified' ? (
                <div data-testid="diaspora-payment-verified" className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Paiement carte internationale confirmé par le serveur !</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadWarrantyReceipt}
                    disabled={downloadingReceipt}
                    className="w-full py-3 rounded-2xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs flex items-center justify-center gap-2"
                  >
                    {downloadingReceipt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>Télécharger le reçu PDF de garantie</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handlePayByInternationalCard}
                  disabled={!createdOrder || paying || serverLockedAmount === null || serverLockedAmount <= 0}
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  {paying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                  <span>Payer par carte Visa / Mastercard</span>
                </button>
              )}
            </div>

            {/* Galerie Avant / Après (Photos & Vidéos) */}
            <div data-testid="diaspora-gallery" className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#FD6D00]" />
                Rapport Avant / Après (Photos & Vidéos)
              </h3>

              {beforeMedia.length === 0 && afterMedia.length === 0 ? (
                <p className="text-xs text-slate-500 p-3.5 rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                  Dès le démarrage de l&apos;artisan au Bénin, les preuves photos et vidéos Avant / Après apparaîtront ici en direct.
                </p>
              ) : (
                <div className="space-y-3">
                  {[
                    { title: 'Avant intervention', list: beforeMedia },
                    { title: 'Après intervention', list: afterMedia },
                  ].map(({ title, list }) =>
                    list.length > 0 ? (
                      <div key={title} className="space-y-1.5">
                        <span className="text-[11px] font-extrabold uppercase text-slate-500 flex items-center gap-1">
                          <Video className="w-3.5 h-3.5 text-[#0E3864]" /> {title}
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {list.map((item, idx) => {
                            const url = getMediaUrl(item)
                            if (!url) return null
                            return isVideoItem(item) ? (
                              <video
                                key={idx}
                                controls
                                src={url}
                                className="w-full h-28 rounded-xl object-cover bg-slate-900"
                              />
                            ) : (
                              <img
                                key={idx}
                                src={url}
                                alt={`${title} ${idx + 1}`}
                                className="w-full h-28 rounded-xl object-cover border border-slate-200"
                              />
                            )
                          })}
                        </div>
                      </div>
                    ) : null
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}
