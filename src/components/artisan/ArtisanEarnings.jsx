import { useState, useEffect } from 'react'
import { 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  CheckCircle2, 
  Clock, 
  Smartphone, 
  CreditCard, 
  Download, 
  TrendingUp, 
  ShieldCheck,
  Loader2
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import ArtisanBankabilityCard from './ArtisanBankabilityCard'

export default function ArtisanEarnings() {
  const { user } = useAuth()
  const [withdrawalModal, setWithdrawalModal] = useState(false)
  const [momoNumber, setMomoNumber] = useState('')
  const [amount, setAmount] = useState('5000')
  const [network, setNetwork] = useState('MTN Mobile Money')
  const [withdrawSuccess, setWithdrawSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [withdrawError, setWithdrawError] = useState('')
  const [loading, setLoading] = useState(true)

  const [stats, setStats] = useState({
    available_balance: 0,
    pending_balance: 0,
    monthly_earnings: 0,
    total_withdrawn: 0,
    commission_rate: null,
    transactions: []
  })

  const fetchEarnings = async () => {
    try {
      setLoading(true)
      const res = await api.get('/artisan/earnings')
      if (res && res.data) {
        setStats(res.data)
        const bal = Number(res.data.available_balance || 0)
        if (bal >= 2500) {
          setAmount(String(bal))
        } else {
          setAmount('2500')
        }
      }
    } catch (err) {
      console.warn('Error loading earnings:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEarnings()
    if (user?.phone) {
      setMomoNumber(user.phone)
    }
  }, [user])

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setWithdrawError('')

    try {
      await api.post('/artisan/payouts', {
        amount: Number(amount),
        provider: network,
        momo_number: momoNumber || user?.phone || '0146046406'
      })
      setWithdrawSuccess(true)
      fetchEarnings()
      setTimeout(() => {
        setWithdrawSuccess(false)
        setWithdrawalModal(false)
      }, 2500)
    } catch (err) {
      setWithdrawError(err.message || 'Impossible d\'envoyer la demande de retrait.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8 text-left">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Wallet className="w-6 h-6 text-emerald-600" /> Portefeuille & Gains
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Suivez vos revenus en temps réel et effectuez des retraits instantanés via Mobile Money.
          </p>
        </div>

        <button 
          onClick={() => setWithdrawalModal(true)}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/20 transition-all flex items-center gap-2"
        >
          <Smartphone className="w-4 h-4" />
          <span>Retrait Mobile Money</span>
        </button>
      </div>

      {/* Passeport de Bancabilité Artisan : IFA, Micro-épargne 5% & Certificat SFD (#94) */}
      {!loading && (
        <ArtisanBankabilityCard bankabilityOverride={stats.bankability || null} />
      )}

      {/* Wallet Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Solde Disponible (Retirable) */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl space-y-4 relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl"></div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Solde Disponible</span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-extrabold border border-emerald-500/30">
              Retirable
            </span>
          </div>
          <div>
            <p className="text-3xl font-black text-white tabular-nums">
              {loading ? '...' : (stats.available_balance || 0).toLocaleString('fr-FR')} FCFA
            </p>
            <p className="text-xs text-slate-300 mt-1">Directement transférable sur votre numéro MoMo</p>
          </div>
          <div className="pt-2 flex items-center gap-2">
            <button 
              onClick={() => setWithdrawalModal(true)}
              className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all"
            >
              Demander un Virement
            </button>
          </div>
        </div>

        {/* Solde En Attente de Validation */}
        <div className="bg-white p-6 rounded-3xl border border-amber-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">En attente de validation</span>
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[10px] font-extrabold border border-amber-200 flex items-center gap-1">
              <Clock className="w-3 h-3" /> En cours
            </span>
          </div>
          <p className="text-3xl font-black text-slate-900 tabular-nums">
            {loading ? '...' : Number(stats.pending_balance ?? stats.pending_amount ?? 0).toLocaleString('fr-FR')} FCFA
          </p>
          <p className="text-xs text-slate-500 font-medium leading-relaxed">
            Montants bloqués jusqu&apos;à confirmation finale du client / règlement.
          </p>
        </div>

        {/* Gains du Mois */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gains ce mois-ci</span>
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 tabular-nums">
            {loading ? '...' : (stats.monthly_earnings || 0).toLocaleString('fr-FR')} FCFA
          </p>
          <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {stats.commission_rate !== undefined && stats.commission_rate !== null
                ? `Taux de commission appliqué : ${stats.commission_rate}%`
                : 'Montant net calculé par le serveur'}
            </span>
          </p>
        </div>

        {/* Retraits Effectués */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cumul Retiré</span>
            <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 tabular-nums">
            {loading ? '...' : (stats.total_withdrawn || 0).toLocaleString('fr-FR')} FCFA
          </p>
          <p className="text-xs text-slate-500 font-medium">MTN MoMo &amp; Moov Money</p>
        </div>

      </div>

      {/* Transactions History */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900">Historique des Transactions</h2>
          <span className="text-xs font-bold text-slate-400">
            {stats.transactions?.length || 0} transaction(s)
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
            Chargement des transactions...
          </div>
        ) : stats.transactions && stats.transactions.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {stats.transactions.map((trx, idx) => (
              <div key={trx.id || idx} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    trx.type === 'Retrait MoMo' ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600'
                  }`}>
                    {trx.type === 'Retrait MoMo' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-mono font-bold text-slate-400">{trx.id}</p>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {trx.type}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">{trx.description}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{trx.date}</p>
                  </div>
                </div>

                <div className="text-right sm:text-right">
                  <p className={`text-sm font-black ${trx.type === 'Retrait MoMo' ? 'text-orange-600' : 'text-emerald-600'}`}>
                    {trx.netAmount}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-slate-400">
            Aucune transaction ni virement enregistré pour le moment.
          </div>
        )}
      </div>

      {/* Withdrawal Modal */}
      {withdrawalModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 text-left space-y-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-orange-500" /> Virement Mobile Money
              </h3>
              <button onClick={() => setWithdrawalModal(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            {withdrawSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-black text-slate-900">Virement Mobile Money validé</h4>
                <p className="text-xs text-slate-600">Votre virement de {Number(amount).toLocaleString('fr-FR')} FCFA vers le numéro {momoNumber || 'MoMo'} ({network}) a été approuvé. Le transfert est en cours d'acheminement vers votre compte.</p>
              </div>
            ) : (
              <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                {withdrawError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{withdrawError}</span>
                  </div>
                )}

                {/* Info Seuil Minimum SasPay */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>Solde retirable disponible</span>
                    <span className="text-emerald-600 font-black">{(stats.available_balance || 0).toLocaleString('fr-FR')} FCFA</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Seuil minimum de retrait Mobile Money : <strong className="text-slate-800">2 500 FCFA</strong>.
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    Frais de transfert MoMo pris en charge par GoRéparr : vous recevez 100% de la somme demandée.
                  </p>
                  {(stats.available_balance || 0) < 2500 && (
                    <p className="text-[11px] text-amber-700 font-semibold pt-1">
                      Votre solde actuel est inférieur au seuil de 2 500 FCFA. Il augmentera dès vos prochaines interventions terminées.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Réseau Mobile Money</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setNetwork('MTN')}
                      className={`p-3 rounded-xl border text-xs font-extrabold transition-all ${
                        network === 'MTN' ? 'bg-amber-400 border-amber-500 text-slate-900 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      MTN MoMo
                    </button>
                    <button
                      type="button"
                      onClick={() => setNetwork('MOOV')}
                      className={`p-3 rounded-xl border text-xs font-extrabold transition-all ${
                        network === 'MOOV' ? 'bg-blue-600 border-blue-700 text-white shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      Moov Money
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Numéro de Téléphone (Bénin)</label>
                  <input
                    type="tel"
                    value={momoNumber}
                    onChange={(e) => setMomoNumber(e.target.value.replace(/[^0-9\s]/g, ''))}
                    placeholder="ex: 0197000000"
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">Montant à retirer (FCFA)</label>
                    {(stats.available_balance || 0) >= 2500 && (
                      <button
                        type="button"
                        onClick={() => setAmount(String(stats.available_balance))}
                        className="text-[11px] font-bold text-orange-600 hover:text-orange-700 underline"
                      >
                        Retirer tout le solde
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    max={stats.available_balance || 0}
                    min="2500"
                    step="100"
                    required
                    disabled={(stats.available_balance || 0) < 2500}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500">
                    <span>Minimum : 2 500 FCFA</span>
                    <span>Max disponible : {(stats.available_balance || 0).toLocaleString('fr-FR')} FCFA</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting || (stats.available_balance || 0) < 2500 || Number(amount) < 2500 || Number(amount) > (stats.available_balance || 0)}
                    className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Transmission en cours...</span>
                      </>
                    ) : (
                      <span>Valider le virement ({Number(amount || 0).toLocaleString('fr-FR')} FCFA)</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
