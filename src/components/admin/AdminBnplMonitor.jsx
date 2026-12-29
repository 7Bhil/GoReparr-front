import { useEffect, useState } from 'react'
import { ShieldAlert, Lock, Unlock, Loader2, Award, AlertTriangle } from 'lucide-react'
import { api } from '@/services/api'
import { resolveTierMeta } from '@/components/dashboard/ClientBnplPanel'

export default function AdminBnplMonitor() {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [feedback, setFeedback] = useState('')

  const fetchAccounts = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/bnpl/accounts', { staleTimeMs: 15000 })
      const list = Array.isArray(res) ? res : res?.data || res?.accounts || []
      setAccounts(list)
    } catch {
      setAccounts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAccounts()
  }, [])

  const handleReviewSignals = async (account, action) => {
    if (!account?.id || busyId) return
    setBusyId(account.id)
    setFeedback('')
    try {
      const res = await api.post(
        `/admin/bnpl/accounts/${encodeURIComponent(account.id)}/review-signals`,
        { action }
      )
      const updated = res?.account || {}
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === account.id
            ? {
                ...a,
                ...(updated.score !== undefined ? { score: updated.score } : {}),
                ...(updated.tier ? { tier: updated.tier } : {}),
                ...(updated.credit_limit_xof !== undefined ? { max_limit: updated.credit_limit_xof, credit_limit_xof: updated.credit_limit_xof } : {}),
                signals: updated.signals ?? a.signals,
                pending_signals: updated.pending_signals ?? null,
              }
            : a
        )
      )
      setFeedback(res?.message || 'Signaux mis à jour.')
    } catch (err) {
      setFeedback(err?.message || 'Impossible de traiter les signaux déclarés.')
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleFreeze = async (account) => {
    if (!account?.id || busyId) return
    const action = account.frozen ? 'unfreeze' : 'freeze'
    setBusyId(account.id)
    setFeedback('')
    try {
      const res = await api.post(`/admin/bnpl/accounts/${encodeURIComponent(account.id)}/${action}`, {})
      setAccounts((prev) =>
        prev.map((a) => (a.id === account.id ? { ...a, frozen: !account.frozen } : a))
      )
      setFeedback(
        res?.message ||
          (action === 'freeze'
            ? `Plafond BNPL gelé pour ${account.client_name}.`
            : `Plafond BNPL dégelé pour ${account.client_name}.`)
      )
    } catch (err) {
      setFeedback(err?.message || "Impossible de mettre à jour le statut BNPL.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6 text-left">
      <div>
        <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <Award className="w-6 h-6 text-[#FD6D00]" />
          Scoring BNPL, Retards & Gels de Plafond
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Suivi serveur des scores clients (0–100 pts), plafonds pièces (0 à 150 000 FCFA) et contrôle des impayés.
        </p>
      </div>

      {feedback && (
        <div role="status" className="p-3.5 rounded-2xl bg-slate-900 text-white text-xs font-bold">
          {feedback}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#FD6D00] mx-auto" />
          </div>
        ) : accounts.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">
            Aucun dossier BNPL enregistré pour le moment.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-extrabold">Client</th>
                  <th className="px-4 py-3 font-extrabold">Score</th>
                  <th className="px-4 py-3 font-extrabold">Statut</th>
                  <th className="px-4 py-3 font-extrabold">Plafond BNPL</th>
                  <th className="px-4 py-3 font-extrabold">Retards</th>
                  <th className="px-4 py-3 font-extrabold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((acc) => {
                  const tier = resolveTierMeta(acc.tier)
                  const overdueAmount = Number(acc.overdue_amount || 0)
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        <div>{acc.client_name}</div>
                        <div className="text-[10px] font-normal text-slate-500">{acc.phone || acc.email}</div>
                        {acc.pending_signals && (
                          <div className="mt-2 p-2 rounded-xl bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-900 space-y-1">
                            <div>Déclaration en attente :</div>
                            <div>
                              {acc.pending_signals.identity_and_momo_over_1y ? 'Identité+MoMo ✓' : 'Identité+MoMo ✗'}
                              {' • '}
                              {acc.pending_signals.profile_type || 'statut non renseigné'}
                              {acc.pending_signals.referred_by_green_client ? ' • parrainage déclaré (à vérifier)' : ''}
                            </div>
                            <div className="flex gap-1.5 pt-1">
                              <button
                                type="button"
                                disabled={busyId === acc.id}
                                onClick={() => handleReviewSignals(acc, 'approve')}
                                className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-extrabold disabled:opacity-50"
                              >
                                Valider
                              </button>
                              <button
                                type="button"
                                disabled={busyId === acc.id}
                                onClick={() => handleReviewSignals(acc, 'reject')}
                                className="px-2 py-1 rounded-lg bg-slate-700 text-white font-extrabold disabled:opacity-50"
                              >
                                Rejeter
                              </button>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-black text-slate-900">{acc.score}/100</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${tier.badgeClass}`}>
                          {tier.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-black tabular-nums text-[#0E3864]">
                        {Number(acc.max_limit || 0).toLocaleString('fr-FR')} FCFA
                      </td>
                      <td className="px-4 py-3">
                        {overdueAmount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-red-700 font-extrabold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {overdueAmount.toLocaleString('fr-FR')} FCFA
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-bold">Aucun retard</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={busyId === acc.id}
                          onClick={() => handleToggleFreeze(acc)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition-colors disabled:opacity-50 ${
                            acc.frozen
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-red-600 hover:bg-red-700 text-white'
                          }`}
                        >
                          {acc.frozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          <span>{acc.frozen ? 'Dégeler plafond' : 'Geler plafond'}</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>Les scores et plafonds sont calculés exclusivement par le serveur ; le gel bloque immédiatement tout nouveau dossier BNPL pièces.</span>
      </div>
    </div>
  )
}
