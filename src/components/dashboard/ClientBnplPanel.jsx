import { useEffect, useState } from 'react'
import {
  Award,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { api } from '@/services/api'

export const BNPL_TIERS = Object.freeze({
  platine: {
    key: 'platine',
    label: 'Platine',
    maxLimit: 150000,
    range: '85–100 pts',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    barClass: 'bg-indigo-600',
  },
  vert: {
    key: 'vert',
    label: 'Vert',
    maxLimit: 100000,
    range: '70–84 pts',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    barClass: 'bg-emerald-600',
  },
  orange: {
    key: 'orange',
    label: 'Orange',
    maxLimit: 50000,
    range: '50–69 pts',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
  },
  rouge: {
    key: 'rouge',
    label: 'Rouge',
    maxLimit: 0,
    range: '0–49 pts',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    barClass: 'bg-red-600',
  },
})

export function resolveTierMeta(tierName = '') {
  const normalized = String(tierName || '').toLowerCase().trim()
  if (normalized.includes('plat')) return BNPL_TIERS.platine
  if (normalized.includes('vert') || normalized.includes('green')) return BNPL_TIERS.vert
  if (normalized.includes('orang')) return BNPL_TIERS.orange
  return BNPL_TIERS.rouge
}

/**
 * Sélecteur de paiement devis strictement piloté par les calculs serveur :
 * - « Payer 100% comptant »
 * - « Payer en 2x/3x (BNPL pièces uniquement — main-d'œuvre payée comptant) »
 * Aucune décision d'éligibilité n'est approuvée côté client.
 */
export function BnplQuotePaymentSelector({
  quoteOffer = null,
  selectedPlan = 'cash',
  onSelectPlan,
  onConfirmPlan,
  confirming = false,
  confirmedMessage = '',
  confirmError = '',
}) {
  const serverEligible = quoteOffer?.bnpl_eligible === true
  const schedules = Array.isArray(quoteOffer?.schedules) ? quoteOffer.schedules : []
  const laborCashAmount = Number(quoteOffer?.labor_amount ?? 0)
  const partsAmount = Number(quoteOffer?.parts_amount ?? 0)
  const totalCashAmount = Number(quoteOffer?.total_amount ?? laborCashAmount + partsAmount)

  const activeSchedule = schedules.find((s) => s.plan === selectedPlan) || schedules[0] || null
  const canConfirmSelected =
    selectedPlan === 'cash' || (serverEligible && schedules.some((s) => s.plan === selectedPlan))

  return (
    <div data-testid="bnpl-quote-selector" className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black text-[#0E3864] flex items-center gap-1.5">
          <CreditCard className="w-4 h-4 text-[#FD6D00]" />
          Mode de règlement du devis
        </span>
        <span className="text-[11px] font-bold text-slate-500">
          Main-d&apos;œuvre comptant : {laborCashAmount.toLocaleString('fr-FR')} FCFA • Pièces : {partsAmount.toLocaleString('fr-FR')} FCFA
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onSelectPlan?.('cash')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            selectedPlan === 'cash'
              ? 'bg-[#0E3864] text-white border-[#0E3864] shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="block text-xs font-black">Payer 100% comptant</span>
          <span className={`block text-[11px] mt-0.5 ${selectedPlan === 'cash' ? 'text-slate-200' : 'text-slate-500'}`}>
            Total immédiat : {totalCashAmount.toLocaleString('fr-FR')} FCFA
          </span>
        </button>

        <button
          type="button"
          disabled={!serverEligible || schedules.length === 0}
          onClick={() => onSelectPlan?.(schedules[0]?.plan || 'bnpl_2x')}
          className={`p-3.5 rounded-2xl border text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
            selectedPlan !== 'cash'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
              : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-400'
          }`}
        >
          <span className="block text-xs font-black">
            Payer en 2x/3x (BNPL pièces)
          </span>
          <span className={`block text-[11px] mt-0.5 ${selectedPlan !== 'cash' ? 'text-emerald-100' : 'text-slate-500'}`}>
            {serverEligible
              ? "Pièces fractionnées • Main-d'œuvre réglée à J0"
              : quoteOffer?.ineligible_reason || 'Non éligible selon le calcul serveur'}
          </span>
        </button>
      </div>

      {serverEligible && selectedPlan !== 'cash' && schedules.length > 0 && (
        <div data-testid="bnpl-schedule-box" className="p-3.5 rounded-2xl bg-white border border-emerald-200 space-y-2.5">
          {schedules.length > 1 && (
            <div className="flex gap-2">
              {schedules.map((sch) => (
                <button
                  key={sch.plan}
                  type="button"
                  onClick={() => onSelectPlan?.(sch.plan)}
                  className={`px-3 py-1 rounded-xl text-[11px] font-extrabold border ${
                    selectedPlan === sch.plan
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {sch.label || sch.plan}
                </button>
              ))}
            </div>
          )}

          {activeSchedule && Array.isArray(activeSchedule.installments) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {activeSchedule.installments.map((inst, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="block font-mono text-[10px] font-black text-[#0E3864]">
                    {inst.due_label || `Échéance ${idx + 1}`}
                  </span>
                  <span className="block font-black text-emerald-700 tabular-nums mt-0.5">
                    {Number(inst.amount || 0).toLocaleString('fr-FR')} FCFA
                  </span>
                  {inst.note && <span className="block text-[10px] text-slate-500">{inst.note}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {confirmError && (
        <p role="alert" className="text-xs font-bold text-red-600">
          {confirmError}
        </p>
      )}

      {confirmedMessage ? (
        <div
          data-testid="bnpl-plan-confirmed"
          className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{confirmedMessage}</span>
        </div>
      ) : (
        typeof onConfirmPlan === 'function' && (
          <button
            type="button"
            disabled={confirming || !canConfirmSelected}
            onClick={() => onConfirmPlan(selectedPlan)}
            className="w-full py-3 px-4 rounded-2xl bg-[#FD6D00] hover:bg-[#DF5E00] disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 transition-colors"
          >
            {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>
              {selectedPlan === 'cash'
                ? 'Confirmer le paiement 100% comptant'
                : 'Confirmer ce plan BNPL (pièces)'}
            </span>
          </button>
        )
      )}
    </div>
  )
}

export default function ClientBnplPanel({ quoteOfferOverride = null }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectedPlan, setSelectedPlan] = useState('cash')
  const [confirmingPlan, setConfirmingPlan] = useState(false)
  const [confirmedPlanMessage, setConfirmedPlanMessage] = useState('')
  const [confirmPlanError, setConfirmPlanError] = useState('')
  const [payingInstallmentId, setPayingInstallmentId] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [signals, setSignals] = useState({
    identity_and_momo_over_1y: false,
    profile_type: '',
    referred_by_green_client: false,
  })
  const [savingSignals, setSavingSignals] = useState(false)
  const [signalsFeedback, setSignalsFeedback] = useState('')

  const loadScore = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await api.get('/bnpl/score', { staleTimeMs: 15000 })
      const raw = res?.data || res
      if (!raw || typeof raw !== 'object') {
        setProfile(null)
        setLoadError('Réponse de scoring BNPL invalide reçue du serveur.')
        return
      }
      // Normaliser le contrat backend PR #73 ({ score: { score, tier, credit_limit_xof, is_frozen }, matrix })
      const scoreObj = typeof raw.score === 'object' && raw.score !== null ? raw.score : null
      const numericScore = scoreObj ? scoreObj.score : raw.score
      if (numericScore === undefined || numericScore === null) {
        setProfile(null)
        setLoadError('Réponse de scoring BNPL invalide reçue du serveur.')
        return
      }
      const maxLimit =
        scoreObj?.credit_limit_xof ??
        raw.matrix?.credit_limit_xof ??
        raw.max_limit ??
        raw.credit_limit_xof ??
        0
      if (raw.profile_signals && typeof raw.profile_signals === 'object') {
        setSignals({
          identity_and_momo_over_1y: Boolean(raw.profile_signals.identity_and_momo_over_1y),
          profile_type: String(raw.profile_signals.profile_type || ''),
          referred_by_green_client: Boolean(raw.profile_signals.referred_by_green_client),
        })
      }
      setProfile({
        ...raw,
        score: Number(numericScore),
        tier: scoreObj?.tier ?? raw.matrix?.tier ?? raw.tier ?? 'rouge',
        max_limit: Number(maxLimit),
        available_limit: Number(raw.available_limit ?? scoreObj?.available_limit_xof ?? maxLimit),
        frozen: Boolean(scoreObj?.is_frozen ?? raw.is_frozen ?? raw.frozen),
        installments: Array.isArray(raw.installments) ? raw.installments : [],
        active_quote_offer: raw.active_quote_offer || null,
      })
    } catch (err) {
      setProfile(null)
      setLoadError(
        err?.message || 'Impossible de charger votre Score GoRéparr depuis le serveur. Veuillez réessayer.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadScore()
  }, [])

  const handleConfirmQuotePlan = async (plan) => {
    const activeOffer = quoteOfferOverride || profile?.active_quote_offer || null
    const orderId = activeOffer?.order_id
    const quoteId = activeOffer?.quote_id || activeOffer?.id
    if ((!orderId && !quoteId) || confirmingPlan || confirmedPlanMessage) {
      if (!orderId && !quoteId) {
        setConfirmPlanError('Identifiant de commande ou devis manquant pour soumettre ce plan BNPL.')
      }
      return
    }
    setConfirmingPlan(true)
    setConfirmPlanError('')
    setConfirmedPlanMessage('')
    try {
      let res
      if (plan !== 'cash' && orderId) {
        // Contrat backend PR #73 : POST /api/v1/bnpl/plans
        res = await api.post('/bnpl/plans', {
          order_id: Number(orderId),
          labor_amount_xof: Math.max(0, Math.round(Number(activeOffer?.labor_amount ?? 0))),
          parts_amount_xof: Math.max(1, Math.round(Number(activeOffer?.parts_amount ?? 0))),
          plan,
        })
      } else {
        res = await api.post(`/client/bnpl/quotes/${encodeURIComponent(quoteId || orderId)}/confirm`, {
          plan,
          ...(orderId ? { order_id: orderId } : {}),
        })
      }
      setConfirmedPlanMessage(
        res?.message ||
          (plan === 'cash'
            ? 'Règlement comptant confirmé côté serveur.'
            : 'Plan de paiement BNPL pièces créé et confirmé par le serveur.')
      )
      await loadScore()
    } catch (err) {
      setConfirmPlanError(
        err?.message || 'Le serveur n’a pas pu valider ce mode de règlement (vérifiez qu’un plan n’existe pas déjà pour cette commande).'
      )
    } finally {
      setConfirmingPlan(false)
    }
  }

  const handleSaveSignals = async (e) => {
    e.preventDefault()
    if (savingSignals) return
    setSavingSignals(true)
    setSignalsFeedback('')
    try {
      const res = await api.put('/bnpl/profile', {
        identity_and_momo_over_1y: Boolean(signals.identity_and_momo_over_1y),
        profile_type: signals.profile_type || '',
        referred_by_green_client: Boolean(signals.referred_by_green_client),
      })
      setSignalsFeedback(res?.message || 'Déclaration enregistrée, en attente de validation admin/KYC.')
      await loadScore()
    } catch (err) {
      setSignalsFeedback(err?.message || 'Impossible de mettre à jour votre profil de scoring.')
    } finally {
      setSavingSignals(false)
    }
  }

  const handleEarlyPay = async (installmentId) => {
    if (!installmentId || payingInstallmentId) return
    setPayingInstallmentId(installmentId)
    setFeedback('')
    try {
      const res = await api.post(`/client/bnpl/installments/${encodeURIComponent(installmentId)}/pay-early`, {})
      setFeedback(res?.message || 'Règlement anticipé enregistré côté serveur.')
      await loadScore()
    } catch (err) {
      setFeedback(err?.message || 'Impossible de procéder au règlement anticipé pour le moment.')
    } finally {
      setPayingInstallmentId(null)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#FD6D00] mx-auto" />
        <p className="text-xs font-bold text-slate-500 mt-2">Chargement de votre Score GoRéparr...</p>
      </div>
    )
  }

  if (loadError || !profile) {
    return (
      <div
        data-testid="bnpl-error-state"
        role="alert"
        className="bg-white rounded-3xl border border-red-200 p-8 text-center space-y-4"
      >
        <AlertTriangle className="w-9 h-9 text-red-500 mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-black text-slate-900">
            Score GoRéparr temporairement indisponible
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {loadError || 'Impossible de récupérer votre scoring BNPL depuis le serveur.'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadScore}
          className="px-5 py-2.5 rounded-2xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs"
        >
          Réessayer
        </button>
      </div>
    )
  }

  const score = Math.min(100, Math.max(0, Number(profile?.score ?? 0)))
  const tierMeta = resolveTierMeta(profile?.tier || 'rouge')
  const serverMaxLimit = Number(profile?.max_limit ?? tierMeta.maxLimit ?? 0)
  const availableLimit = Number(profile?.available_limit ?? serverMaxLimit)
  const isFrozen = profile?.frozen === true
  const installments = Array.isArray(profile?.installments) ? profile.installments : []
  const quoteOffer = quoteOfferOverride || profile?.active_quote_offer || null

  return (
    <div className="space-y-6 text-left">
      {/* Carte Score GoRéparr */}
      <section data-testid="bnpl-score-card" className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-bold uppercase text-[#FD6D00] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Score GoRéparr & BNPL Pièces (Calcul serveur)
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              {score} / 100 pts
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              data-testid="bnpl-tier-badge"
              className={`px-3.5 py-1.5 rounded-full text-xs font-black border inline-flex items-center gap-1.5 ${tierMeta.badgeClass}`}
            >
              <Award className="w-4 h-4" />
              Statut {tierMeta.label}
            </span>
            <div className="px-4 py-2 rounded-2xl bg-[#0E3864] text-white text-right">
              <span className="block text-[10px] text-slate-300 font-bold uppercase">Plafond BNPL autorisé</span>
              <span data-testid="bnpl-limit-value" className="text-sm font-black text-amber-300 tabular-nums">
                {serverMaxLimit.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
          </div>
        </div>

        {/* Barre de score + 4 paliers */}
        <div className="space-y-2.5">
          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-full transition-all ${tierMeta.barClass}`} style={{ width: `${score}%` }} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[BNPL_TIERS.rouge, BNPL_TIERS.orange, BNPL_TIERS.vert, BNPL_TIERS.platine].map((tier) => {
              const isCurrent = tier.key === tierMeta.key
              return (
                <div
                  key={tier.key}
                  data-testid={`bnpl-tier-card-${tier.key}`}
                  className={`p-3 rounded-2xl border ${
                    isCurrent ? `${tier.badgeClass} ring-2 ring-offset-1 ring-slate-300` : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <span className="block font-black">{tier.label}</span>
                  <span className="block text-[11px] font-mono">{tier.maxLimit.toLocaleString('fr-FR')} FCFA</span>
                  <span className="block text-[10px] opacity-80">{tier.range}</span>
                </div>
              )
            })}
          </div>
        </div>

        {isFrozen ? (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Votre plafond BNPL est temporairement gelé par l&apos;administration (échéance en retard).</span>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Disponible sur pièces : <strong>{availableLimit.toLocaleString('fr-FR')} FCFA</strong>
            </span>
            <span className="text-[11px] text-slate-500">
              Main-d&apos;œuvre toujours réglée comptant à J0.
            </span>
          </div>
        )}
      </section>

      {/* Profil déclaratif utilisé par l'algorithme de scoring */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FD6D00]" />
            Mon profil de scoring GoRéparr
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Complétez ces informations pour demander votre score initial. Chaque déclaration est vérifiée par l&apos;équipe GoRéparr (KYC/admin) avant d&apos;être appliquée.
            20 pts si identité + Mobile Money &gt; 1 an, 35 pts salarié/fonctionnaire, 40 pts diaspora carte, 25 pts commerçant, 10 pts parrainage vérifié.
          </p>
        </div>

        {profile?.pending_signals && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
            Déclaration en attente de validation admin/KYC — elle ne modifie pas votre score pour le moment.
          </div>
        )}

        <form onSubmit={handleSaveSignals} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1.5">
            <span className="block font-bold text-slate-700">Statut professionnel</span>
            <select
              value={signals.profile_type}
              onChange={(e) => setSignals((prev) => ({ ...prev, profile_type: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800"
            >
              <option value="">Non renseigné</option>
              <option value="salaried">Salarié / Fonctionnaire (+35 pts)</option>
              <option value="diaspora_card">Diaspora / Carte bancaire (+40 pts)</option>
              <option value="merchant">Commerçant établi (+25 pts)</option>
              <option value="other">Autre</option>
            </select>
          </label>

          <div className="space-y-2.5">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={signals.identity_and_momo_over_1y}
                onChange={(e) => setSignals((prev) => ({ ...prev, identity_and_momo_over_1y: e.target.checked }))}
                className="mt-0.5 accent-[#FD6D00]"
              />
              <span className="font-semibold text-slate-700">Identité vérifiée + numéro Mobile Money &gt; 1 an (+20 pts)</span>
            </label>
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={signals.referred_by_green_client}
                onChange={(e) => setSignals((prev) => ({ ...prev, referred_by_green_client: e.target.checked }))}
                className="mt-0.5 accent-[#FD6D00]"
              />
              <span className="font-semibold text-slate-700">Parrainé par un client Vert (+10 pts)</span>
            </label>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={savingSignals}
              className="px-5 py-2.5 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs disabled:opacity-50"
            >
              {savingSignals ? 'Enregistrement...' : 'Enregistrer et recalculer mon score'}
            </button>
            {signalsFeedback && (
              <span role="status" className="font-bold text-emerald-700">{signalsFeedback}</span>
            )}
          </div>
        </form>
      </section>

      {/* Sélecteur paiement devis BNPL si devis actif */}
      {quoteOffer && (
        <BnplQuotePaymentSelector
          quoteOffer={quoteOffer}
          selectedPlan={selectedPlan}
          onSelectPlan={(nextPlan) => {
            setSelectedPlan(nextPlan)
            setConfirmPlanError('')
          }}
          onConfirmPlan={handleConfirmQuotePlan}
          confirming={confirmingPlan}
          confirmedMessage={confirmedPlanMessage}
          confirmError={confirmPlanError}
        />
      )}

      {feedback && (
        <div role="status" className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
          {feedback}
        </div>
      )}

      {/* Suivi des échéances BNPL à venir & règlement anticipé */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#0E3864]" />
            Mes échéances BNPL
          </h2>
          <span className="text-xs font-mono font-bold text-slate-500">{installments.length} échéance(s)</span>
        </div>

        {installments.length === 0 ? (
          <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center">
            Aucune échéance BNPL en cours.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {installments.map((inst) => {
              const isPaid = String(inst.status).toLowerCase() === 'paid'
              const isLate = String(inst.status).toLowerCase() === 'overdue'
              return (
                <div key={inst.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-black text-[#0E3864]">{inst.due_label || inst.due_date}</span>
                    <span className="text-slate-600 ml-2 font-semibold">{inst.order_ref || `Échéance #${inst.id}`}</span>
                    {isLate && (
                      <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-bold text-[10px]">
                        <AlertTriangle className="w-3 h-3" /> En retard
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-black text-slate-900 tabular-nums">
                      {Number(inst.amount || 0).toLocaleString('fr-FR')} FCFA
                    </span>
                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-extrabold">
                        <CheckCircle2 className="w-4 h-4" /> Réglée
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={payingInstallmentId === inst.id}
                        onClick={() => handleEarlyPay(inst.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] disabled:opacity-50"
                      >
                        {payingInstallmentId === inst.id ? 'Traitement...' : 'Régler par anticipation'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
