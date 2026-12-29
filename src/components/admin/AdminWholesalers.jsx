import { useEffect, useMemo, useState } from 'react'
import {
  Store,
  Plus,
  Search,
  MapPin,
  Phone,
  Edit3,
  Power,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Building2,
} from 'lucide-react'
import { api } from '@/services/api'

const DEFAULT_TRADES = [
  'Électricité',
  'Plomberie',
  'Froid & Climatisation',
  'Menuiserie',
  'Serrurerie',
  'Maçonnerie',
  'Peinture',
  'Électroménager',
]

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  shop_name: '',
  trades: ['Électricité'],
  city: 'Cotonou',
  neighborhood: '',
  address: '',
  latitude: '',
  longitude: '',
  phone: '',
  ifu_number: '',
  momo_number: '',
  is_active: true,
}

export default function AdminWholesalers() {
  const [wholesalers, setWholesalers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [search, setSearch] = useState('')
  const [tradeFilter, setTradeFilter] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState(null)

  const fetchWholesalers = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get('/admin/wholesalers', { staleTimeMs: 0 })
      const list = Array.isArray(res) ? res : res?.data || []
      setWholesalers(list)
    } catch (err) {
      setError(err?.message || 'Impossible de charger les grossistes partenaires.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchWholesalers()
  }, [])

  const allTrades = useMemo(() => {
    const set = new Set(DEFAULT_TRADES)
    wholesalers.forEach((w) => {
      ;(w.trades || []).forEach((t) => set.add(t))
    })
    return Array.from(set)
  }, [wholesalers])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return wholesalers.filter((w) => {
      if (tradeFilter) {
        const hasTrade = (w.trades || []).some(
          (t) => String(t).toLowerCase() === tradeFilter.toLowerCase()
        )
        if (!hasTrade) return false
      }
      if (!q) return true
      return (
        String(w.shop_name || '').toLowerCase().includes(q) ||
        String(w.city || '').toLowerCase().includes(q) ||
        String(w.address || '').toLowerCase().includes(q) ||
        String(w.phone || '').toLowerCase().includes(q) ||
        String(w.user?.email || '').toLowerCase().includes(q)
      )
    })
  }, [wholesalers, search, tradeFilter])

  const totalMonthlyLedger85 = useMemo(
    () => wholesalers.reduce((acc, w) => acc + Number(w.monthly_ledger_85_xof || 0), 0),
    [wholesalers]
  )

  const openCreateModal = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFeedback(null)
    setModalOpen(true)
  }

  const openEditModal = (w) => {
    setEditing(w)
    setForm({
      name: w.user?.name || '',
      email: w.user?.email || '',
      password: '',
      shop_name: w.shop_name || '',
      trades: Array.isArray(w.trades) && w.trades.length > 0 ? w.trades : ['Électricité'],
      city: w.city || '',
      neighborhood: w.neighborhood || '',
      address: w.address || '',
      latitude: w.latitude ?? '',
      longitude: w.longitude ?? '',
      phone: w.phone || '',
      ifu_number: w.ifu_number || '',
      momo_number: w.momo_number || '',
      is_active: Boolean(w.is_active),
    })
    setFeedback(null)
    setModalOpen(true)
  }

  const toggleTradeSelection = (trade) => {
    setForm((prev) => {
      const exists = prev.trades.includes(trade)
      const next = exists
        ? prev.trades.filter((t) => t !== trade)
        : [...prev.trades, trade]
      return { ...prev, trades: next }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.trades.length === 0) {
      setFeedback({ type: 'error', text: 'Sélectionnez au moins un corps de métier.' })
      return
    }
    setSaving(true)
    setFeedback(null)
    try {
      const payload = {
        name: form.name.trim(),
        shop_name: form.shop_name.trim(),
        trades: form.trades,
        city: form.city.trim(),
        neighborhood: form.neighborhood.trim() || null,
        address: form.address.trim(),
        latitude: form.latitude !== '' ? Number(form.latitude) : null,
        longitude: form.longitude !== '' ? Number(form.longitude) : null,
        phone: form.phone.trim(),
        ifu_number: form.ifu_number.trim() || null,
        momo_number: form.momo_number.trim() || null,
        is_active: Boolean(form.is_active),
      }

      if (editing) {
        await api.put(`/admin/wholesalers/${editing.id}`, payload)
        setFeedback({ type: 'success', text: 'Grossiste mis à jour avec succès.' })
      } else {
        await api.post('/admin/wholesalers', {
          ...payload,
          email: form.email.trim(),
          password: form.password,
        })
        setFeedback({ type: 'success', text: 'Grossiste partenaire créé avec succès.' })
      }
      setModalOpen(false)
      await fetchWholesalers()
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Erreur lors de la sauvegarde du grossiste.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (w) => {
    setTogglingId(w.id)
    setFeedback(null)
    try {
      await api.patch(`/admin/wholesalers/${w.id}/toggle`)
      setWholesalers((prev) =>
        prev.map((item) => (item.id === w.id ? { ...item, is_active: !item.is_active } : item))
      )
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Impossible de modifier le statut du grossiste.',
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0E3864] font-heading flex items-center gap-2.5">
            <Store className="w-6 h-6 text-[#FD6D00]" />
            <span>Réseau Grossistes Partenaires</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Annuaire multi-métiers, affectation automatique des Bons Pièces Zéro Cash et suivi du grand livre fournisseur (85%).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FD6D00] hover:bg-[#E06000] text-white text-xs font-extrabold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau Grossiste</span>
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#0E3864]/10 text-[#0E3864] flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Grossistes Actifs</p>
            <p className="text-xl font-black text-[#0E3864] font-heading">
              {wholesalers.filter((w) => w.is_active).length} / {wholesalers.length}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 sm:col-span-2">
          <div className="w-11 h-11 rounded-xl bg-[#FD6D00]/10 text-[#FD6D00] flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Grand Livre Fournisseurs — Mois en cours (85% net à reverser)
            </p>
            <p className="text-xl font-black text-[#0E3864] font-heading tabular-nums">
              {totalMonthlyLedger85.toLocaleString('fr-FR')} FCFA
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par magasin, ville, téléphone ou email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:bg-white focus:outline-none focus:border-[#FD6D00]"
          />
        </div>
        <select
          value={tradeFilter}
          onChange={(e) => setTradeFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none focus:border-[#FD6D00]"
        >
          <option value="">Tous les corps de métier</option>
          {allTrades.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#FD6D00]" />
            <span>Chargement des grossistes...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs font-bold text-red-600">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Aucun grossiste partenaire trouvé pour ce filtre.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Magasin & Compte</th>
                  <th className="px-4 py-3">Métiers couverts</th>
                  <th className="px-4 py-3">Localisation</th>
                  <th className="px-4 py-3 text-right">Grand Livre 85% (Mois)</th>
                  <th className="px-4 py-3 text-center">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-[#0E3864] font-heading">{w.shop_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {w.user?.name || 'Responsable'} • {w.user?.email || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500 inline-flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-[#FD6D00]" />
                        <span>{w.phone}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {(w.trades || []).map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-full bg-[#0E3864]/10 text-[#0E3864] text-[10px] font-extrabold"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-800 inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#FD6D00]" />
                        <span>
                          {w.city}
                          {w.neighborhood ? ` — ${w.neighborhood}` : ''}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{w.address}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <p className="font-black text-[#0E3864] tabular-nums">
                        {Number(w.monthly_ledger_85_xof || 0).toLocaleString('fr-FR')} FCFA
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {w.monthly_redeemed_count || 0} bon(s) encaissé(s)
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                          w.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {w.is_active ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(w)}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#0E3864] hover:bg-slate-100"
                          title="Modifier"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === w.id}
                          onClick={() => handleToggleActive(w)}
                          className={`p-2 rounded-xl border transition-colors ${
                            w.is_active
                              ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                          title={w.is_active ? 'Désactiver' : 'Activer'}
                        >
                          {togglingId === w.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Power className="w-3.5 h-3.5" />
                          )}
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-base font-extrabold text-[#0E3864] font-heading">
                {editing ? 'Modifier le Grossiste Partenaire' : 'Nouveau Grossiste Partenaire'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nom du magasin *</label>
                  <input
                    type="text"
                    required
                    value={form.shop_name}
                    onChange={(e) => setForm({ ...form, shop_name: e.target.value })}
                    placeholder="Ex: Quincaillerie Centrale Cotonou"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nom du gérant *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex: Jean-Marc Dossou"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
              </div>

              {!editing && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Email de connexion *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="grossiste@partenaire.bj"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Mot de passe initial *</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="8 caractères minimum"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-2">Corps de métier couverts *</label>
                <div className="flex flex-wrap gap-2">
                  {DEFAULT_TRADES.map((trade) => {
                    const selected = form.trades.includes(trade)
                    return (
                      <button
                        key={trade}
                        type="button"
                        onClick={() => toggleTradeSelection(trade)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors ${
                          selected
                            ? 'bg-[#0E3864] text-white border-[#0E3864]'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {trade}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ville *</label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Cotonou"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Quartier</label>
                  <input
                    type="text"
                    value={form.neighborhood}
                    onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                    placeholder="Akpakpa, Cadjèhoun..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Adresse complète *</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Rue / Repère exact"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Téléphone *</label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+229 01 ..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Latitude GPS</label>
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    placeholder="6.3702928"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Longitude GPS</label>
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    placeholder="2.3912362"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Numéro IFU (Confidentiel Admin)</label>
                  <input
                    type="text"
                    value={form.ifu_number}
                    onChange={(e) => setForm({ ...form, ifu_number: e.target.value })}
                    placeholder="3202..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Numéro Mobile Money (Règlement 85%)</label>
                  <input
                    type="text"
                    value={form.momo_number}
                    onChange={(e) => setForm({ ...form, momo_number: e.target.value })}
                    placeholder="+229 01 ..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#FD6D00]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#FD6D00] hover:bg-[#E06000] text-white font-extrabold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editing ? 'Enregistrer' : 'Créer le grossiste'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
