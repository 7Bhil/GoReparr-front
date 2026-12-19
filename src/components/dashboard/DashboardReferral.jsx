import { useState, useEffect, useCallback } from 'react'
import { Gift, Copy, CheckCircle2, Users, Wallet, Loader2, AlertCircle, Share2 } from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

export default function DashboardReferral() {
  const { user } = useAuth()
  const [referralData, setReferralData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [claiming, setClaiming] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const loadReferral = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/client/referral')
      setReferralData(res?.data || res)
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Impossible de charger votre programme de parrainage.' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReferral()
  }, [loadReferral])

  const referralCode = referralData?.referral_code || referralData?.code || user?.referral_code || ''
  const shareUrl = referralData?.share_url || (referralCode && typeof window !== 'undefined' ? `${window.location.origin}/signup?ref=${encodeURIComponent(referralCode)}` : '')
  const invitedCount = Number(referralData?.referrals_count ?? referralData?.referred_users?.length ?? 0)
  const rewardBalance = Number(referralData?.reward_balance ?? referralData?.credits_fcfa ?? 0)
  const history = Array.isArray(referralData?.referrals) ? referralData.referrals : (referralData?.referred_users || [])

  const handleCopy = async (text) => {
    if (!text || typeof navigator === 'undefined' || !navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleClaim = async () => {
    setClaiming(true)
    setFeedback(null)
    try {
      const res = await api.post('/client/referral/claim', {})
      setFeedback({ type: 'success', message: res?.message || 'Crédits de parrainage transférés vers votre compte.' })
      await loadReferral()
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Impossible de réclamer vos bonus pour le moment.' })
    } finally {
      setClaiming(false)
    }
  }

  return (
    <div className="space-y-6 text-left">
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-lg">
        <div className="space-y-2 max-w-xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/20 text-orange-300 text-xs font-bold border border-orange-500/30">
            <Gift className="w-3.5 h-3.5" /> Programme Parrainage GoRéparr
          </span>
          <h1 className="text-2xl sm:text-3xl font-black">Invitez vos proches, gagnez des remises</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Partagez votre code personnel : votre filleul profite d'une remise sur sa première intervention et vous cumulez des crédits GoRéparr.
          </p>
        </div>

        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 min-w-[240px] space-y-2">
          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-300 block">Votre code parrain</span>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-lg font-black text-orange-400">
              {loading ? '...' : referralCode || 'Génération en cours'}
            </span>
            {referralCode && (
              <button
                type="button"
                onClick={() => handleCopy(referralCode)}
                className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1"
              >
                {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copié' : 'Copier'}</span>
              </button>
            )}
          </div>
          {shareUrl && (
            <button
              type="button"
              onClick={() => handleCopy(shareUrl)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-orange-400" /> Copier le lien d'invitation
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 ${
          feedback.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase">Filleuls inscrits</p>
            <p className="text-3xl font-black text-slate-900 mt-1">{invitedCount}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase">Cagnotte Parrainage</p>
            <p className="text-3xl font-black text-emerald-600 mt-1">
              {rewardBalance.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            {rewardBalance > 0 && (
              <button
                type="button"
                onClick={handleClaim}
                disabled={claiming}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {claiming ? 'Traitement...' : 'Utiliser mon bonus'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Historique de vos parrainages
          </h2>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" /> Chargement...
          </div>
        ) : history.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold text-slate-700">Aucun filleul inscrit pour le moment</p>
            <p className="text-[11px] text-slate-400">Vos prochains parrainages apparaîtront ici dès l'inscription.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {history.map((item, idx) => (
              <div key={item.id ?? idx} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{item.name || item.referee_name || 'Filleul GoRéparr'}</p>
                  <p className="text-[11px] text-slate-400">
                    {item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'Récent'}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                  +{Number(item.bonus_amount || 1000).toLocaleString('fr-FR')} FCFA
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
