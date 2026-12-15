import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { 
  Wrench, 
  LayoutDashboard, 
  ShoppingBag, 
  Users, 
  UserCheck, 
  Layers, 
  CreditCard, 
  Star, 
  Bell, 
  Settings, 
  TrendingUp, 
  MapPin, 
  Search, 
  LogOut,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  ArrowUpRight,
  ArrowDownLeft,
  FileText,
  ShieldAlert,
  X
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { CAPABILITIES, hasCapability } from '@/auth/permissions'
import AppLoader from '@/components/ui/AppLoader'

export default function AdminDashboard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth()
  const isAllowed = isAuthenticated && hasCapability(user, CAPABILITIES.PORTAL_ADMIN)
  const [activeMenu, setActiveMenu] = useState('dashboard')
  const [stats, setStats] = useState(null)
  const [payouts, setPayouts] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(null)
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const sidebarItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'payments', label: 'Demandes de Virement (MoMo)', icon: CreditCard },
    { id: 'transactions', label: 'Journal des Transactions', icon: FileText },
    { id: 'artisans', label: 'Candidatures Artisans', icon: UserCheck },
    { id: 'users', label: 'Utilisateurs & Clients', icon: Users },
  ]

  useEffect(() => {
    if (!isAllowed) return
    fetchDashboardStats()
  }, [isAllowed])

  useEffect(() => {
    if (!isAllowed) return
    if (activeMenu === 'payments') {
      fetchPayouts()
    } else if (activeMenu === 'transactions') {
      fetchTransactions()
    }
  }, [activeMenu, isAllowed])

  const fetchDashboardStats = async () => {
    try {
      const res = await api.get('/admin/stats')
      if (res && res.data) {
        setStats(res.data)
      } else if (res && res.financials) {
        setStats(res)
      }
    } catch (err) {
      console.error('Error fetching admin stats:', err)
    }
  }

  const fetchPayouts = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/payouts')
      const list = Array.isArray(res) ? res : (res?.data || [])
      setPayouts(list)
    } catch (err) {
      console.error('Error fetching payouts:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchTransactions = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/transactions')
      const list = Array.isArray(res) ? res : (res?.data || [])
      setTransactions(list)
    } catch (err) {
      console.error('Error fetching transactions:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleApprovePayout = async (payoutId) => {
    setActionLoading(payoutId)
    try {
      const res = await api.post(`/admin/payouts/${payoutId}/approve`)
      alert(res.message || 'Demande de virement approuvée avec succès !')
      fetchPayouts()
      fetchDashboardStats()
    } catch (err) {
      alert(err.message || 'Erreur lors de la validation du virement.')
    } finally {
      setActionLoading(null)
    }
  }

  const handleRejectPayout = async (e) => {
    e.preventDefault()
    if (!rejectModal) return
    setActionLoading(rejectModal.id)
    try {
      const res = await api.post(`/admin/payouts/${rejectModal.id}/reject`, {
        reason: rejectReason || 'Solde ou coordonnées invalides.'
      })
      alert(res.message || 'Demande de virement refusée.')
      setRejectModal(null)
      setRejectReason('')
      fetchPayouts()
      fetchDashboardStats()
    } catch (err) {
      alert(err.message || 'Erreur lors du refus.')
    } finally {
      setActionLoading(null)
    }
  }

  if (authLoading) {
    return <AppLoader message="Vérification de la session administrateur..." />
  }

  if (!isAllowed) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-800 text-left font-sans antialiased">
      
      {/* Dark Sidebar */}
      <aside className="w-64 bg-[#0E3864] text-white flex flex-col justify-between border-r border-slate-700/60 shrink-0 sticky top-0 h-screen font-sans">
        <div>
          {/* Logo Header */}
          <div className="h-20 flex items-center px-6 border-b border-slate-700/60">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FD6D00] flex items-center justify-center shadow-lg shadow-[#FD6D00]/20">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white font-heading">
                Go<span className="text-[#FD6D00]">Réparr</span>
              </span>
            </Link>
          </div>

          {/* Navigation Menu */}
          <nav className="p-4 space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Administration</p>
            {sidebarItems.map(item => {
              const Icon = item.icon
              const active = activeMenu === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveMenu(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
                    active 
                      ? 'bg-slate-800 text-orange-400 font-bold border-l-4 border-orange-500 pl-3' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-orange-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <Link to="/" className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors text-xs font-semibold">
            <span>Quitter l'administration</span>
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar */}
        <header className="h-20 bg-white border-b border-slate-200/80 px-8 flex items-center justify-between sticky top-0 z-30">
          <h1 className="text-xl font-extrabold text-slate-900 uppercase">
            SUPERVISION ADMINISTRATEUR & VOLET FINANCIER
          </h1>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="w-9 h-9 rounded-xl bg-orange-500 text-white font-bold text-xs flex items-center justify-center">
                AD
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Admin GoRéparr</p>
                <p className="text-[10px] text-slate-400">Super Administrateur</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">
          
          {/* TAB 1: DASHBOARD OVERVIEW */}
          {activeMenu === 'dashboard' && (
            <div className="space-y-8">
              {/* Top KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Volume Total des Ventes (GMV)</span>
                  <p className="text-2xl font-extrabold text-slate-900 mt-2">
                    {stats ? `${stats.financials.gmv_total.toLocaleString()} FCFA` : '...'}
                  </p>
                  <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Commandes validées</span>
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Commissions Net (15% GoRéparr)</span>
                  <p className="text-2xl font-extrabold text-orange-600 mt-2">
                    {stats ? `${stats.financials.net_commission_goreparr.toLocaleString()} FCFA` : '...'}
                  </p>
                  <p className="text-xs font-semibold text-orange-600 mt-1">
                    Revenu plateforme sécurisé
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Artisans Certifiés & Libres</span>
                  <p className="text-2xl font-extrabold text-slate-900 mt-2">
                    {stats ? stats.artisans.approved : '...'}
                  </p>
                  <p className="text-xs font-semibold text-slate-400 mt-1">
                    {stats ? `${stats.artisans.pending} dossiers en attente` : ''}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Virements MoMo à traiter</span>
                  <p className="text-2xl font-extrabold text-amber-600 mt-2">
                    {stats ? stats.payouts.pending_count : '...'}
                  </p>
                  <p className="text-xs font-semibold text-amber-600 mt-1">
                    {stats ? `${stats.payouts.pending_amount.toLocaleString()} FCFA en attente` : ''}
                  </p>
                </div>
              </div>

              {/* Action Banner */}
              <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0E3864] via-[#0A294A] to-[#0E3864] text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg border border-slate-700/60 font-sans">
                <div className="space-y-1">
                  <h3 className="text-base font-black text-white flex items-center gap-2 font-heading">
                    <CreditCard className="w-5 h-5 text-[#FD6D00]" /> Gestion des Demandes de Retrait Artisans
                  </h3>
                  <p className="text-xs text-slate-200 font-medium">
                    Validez ou refusez les demandes de virement Mobile Money avec vérification du solde net.
                  </p>
                </div>
                <button
                  onClick={() => setActiveMenu('payments')}
                  className="px-6 py-3 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-extrabold text-xs shadow-md transition-all shrink-0 font-heading"
                >
                  Gérer les virements MoMo
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PAYOUTS MODERATION */}
          {activeMenu === 'payments' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-black text-slate-900">Demandes de Virement Mobile Money (MoMo)</h2>
                    <p className="text-xs text-slate-500">
                      Validez ou refusez les retraits soumis par les artisans après vérification du solde disponible.
                    </p>
                  </div>
                  <button
                    onClick={fetchPayouts}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs"
                  >
                    Rafraîchir
                  </button>
                </div>

                {loading ? (
                  <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                    Chargement des demandes de retrait...
                  </div>
                ) : payouts.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Aucune demande de virement enregistrée pour le moment.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase text-[10px]">
                          <th className="py-3 px-2">Référence</th>
                          <th className="py-3 px-2">Artisan</th>
                          <th className="py-3 px-2">Numéro MoMo</th>
                          <th className="py-3 px-2">Opérateur</th>
                          <th className="py-3 px-2">Montant</th>
                          <th className="py-3 px-2">Statut</th>
                          <th className="py-3 px-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-semibold">
                        {payouts.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/50">
                            <td className="py-3.5 px-2 font-mono text-slate-500">{p.payout_ref || `PAY-${p.id}`}</td>
                            <td className="py-3.5 px-2 font-bold text-slate-900">
                              {p.artisan?.user?.name || p.artisan?.workshop_name || 'Artisan Partner'}
                            </td>
                            <td className="py-3.5 px-2 font-mono text-slate-800">{p.momo_number}</td>
                            <td className="py-3.5 px-2">
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                                {p.provider || 'MTN / Moov'}
                              </span>
                            </td>
                            <td className="py-3.5 px-2 font-black text-orange-600">
                              {Number(p.amount).toLocaleString()} FCFA
                            </td>
                            <td className="py-3.5 px-2">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                                p.status === 'approved' 
                                  ? 'bg-emerald-100 text-emerald-800' 
                                  : p.status === 'failed' 
                                  ? 'bg-red-100 text-red-800' 
                                  : 'bg-amber-100 text-amber-800'
                              }`}>
                                {p.status === 'approved' ? 'Validé' : p.status === 'failed' ? 'Refusé' : 'En attente'}
                              </span>
                            </td>
                            <td className="py-3.5 px-2 text-right">
                              {p.status === 'pending' ? (
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => handleApprovePayout(p.id)}
                                    disabled={actionLoading === p.id}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] shadow-sm flex items-center gap-1"
                                  >
                                    {actionLoading === p.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                                    <span>Valider</span>
                                  </button>
                                  <button
                                    onClick={() => setRejectModal(p)}
                                    className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-extrabold text-[11px] border border-red-200 flex items-center gap-1"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span>Refuser</span>
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-mono">Traité</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: TRANSACTIONS AUDIT LOG */}
          {activeMenu === 'transactions' && (
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-orange-500" /> Journal d'Audit & Traçabilité des Transactions
                  </h2>
                  <p className="text-xs text-slate-500">
                    Historique chronologique complet des encaissements de prestations et des retraits Mobile Money.
                  </p>
                </div>
                <button
                  onClick={fetchTransactions}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs"
                >
                  Rafraîchir
                </button>
              </div>

              {loading ? (
                <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
                  Chargement du journal d'audit...
                </div>
              ) : transactions.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Aucune transaction enregistrée dans le système.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {transactions.map((trx, idx) => (
                    <div key={trx.id || idx} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                          trx.type === 'Paiement Client' ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'
                        }`}>
                          {trx.type === 'Paiement Client' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                        </div>

                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-400">{trx.reference}</span>
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              trx.type === 'Paiement Client' ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-700'
                            }`}>
                              {trx.type}
                            </span>
                          </div>
                          <p className="text-xs font-extrabold text-slate-900">{trx.description}</p>
                          <p className="text-[11px] text-slate-500">
                            Client : <span className="font-bold text-slate-700">{trx.client}</span> • Artisan : <span className="font-bold text-slate-700">{trx.artisan}</span>
                          </p>
                        </div>
                      </div>

                      <div className="text-right sm:text-right space-y-0.5">
                        <p className={`text-sm font-black ${trx.type === 'Paiement Client' ? 'text-emerald-600' : 'text-orange-600'}`}>
                          {trx.gross_amount}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400">
                          Commission : <span className="text-orange-600">{trx.commission}</span> • Statut : <span className="text-slate-700">{trx.status}</span>
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">{trx.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </main>

      </div>

      {/* Modal Rejet Payout */}
      {rejectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleRejectPayout} className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 text-left space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-500" /> Refuser la Demande de Virement
              </h3>
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-red-50 border border-red-100 text-red-800 font-semibold">
                Vous vous prêtez à refuser la demande de {Number(rejectModal.amount).toLocaleString()} FCFA pour {rejectModal.artisan?.user?.name || 'l\'artisan'}.
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Motif de Rejet</label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Ex: Solde insuffisant, numéro Mobile Money invalide..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={actionLoading === rejectModal.id}
                className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-md"
              >
                {actionLoading === rejectModal.id ? 'Refus en cours...' : 'Confirmer le Refus'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  )
}
