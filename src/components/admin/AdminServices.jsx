import { useState, useEffect } from 'react'
import { 
  Layers, 
  Wrench, 
  Scissors, 
  Brush, 
  Car, 
  Tv, 
  ShoppingBag, 
  Edit3, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  X, 
  Search, 
  RotateCcw,
  Briefcase,
  AlertCircle,
  FileText,
  Tag
} from 'lucide-react'
import { api } from '@/services/api'
import { DOMAINS_CONFIG, SERVICES_CATALOG } from '@/data/servicesCatalog'

export default function AdminServices() {
  const [activeTab, setActiveTab] = useState('services') // 'services' | 'trades'

  // Prestations State
  const [services, setServices] = useState([])
  const [loadingServices, setLoadingServices] = useState(true)
  const [servicesError, setServicesError] = useState('')
  const [selectedDomainFilter, setSelectedDomainFilter] = useState('Tous')
  const [searchQuery, setSearchQuery] = useState('')
  const [toastMessage, setToastMessage] = useState(null)
  const [resettingCatalog, setResettingCatalog] = useState(false)

  // Corps de Métier (Trades) State
  const [trades, setTrades] = useState([])
  const [loadingTrades, setLoadingTrades] = useState(false)
  const [tradesError, setTradesError] = useState('')
  const [tradeDomainFilter, setTradeDomainFilter] = useState('Tous')
  const [tradeSearch, setTradeSearch] = useState('')

  // Edit Service Modal State
  const [editingService, setEditingService] = useState(null)
  const [editName, setEditName] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [editIsQuote, setEditIsQuote] = useState(false)
  const [editEstTime, setEditEstTime] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  // Create Service Modal State
  const [creatingService, setCreatingService] = useState(false)
  const [newDomain, setNewDomain] = useState('batiment')
  const [newCategory, setNewCategory] = useState('')
  const [newName, setNewName] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [newIsQuote, setNewIsQuote] = useState(false)
  const [newEstTime, setNewEstTime] = useState('30-45 min')
  const [newDescription, setNewDescription] = useState('')
  const [savingCreate, setSavingCreate] = useState(false)

  // Trade Modal State (Create & Edit)
  const [creatingTrade, setCreatingTrade] = useState(false)
  const [newTradeDomain, setNewTradeDomain] = useState('batiment')
  const [newTradeName, setNewTradeName] = useState('')
  const [newTradeDescription, setNewTradeDescription] = useState('')
  const [savingTrade, setSavingTrade] = useState(false)

  const [editingTrade, setEditingTrade] = useState(null)
  const [editTradeDomain, setEditTradeDomain] = useState('batiment')
  const [editTradeName, setEditTradeName] = useState('')
  const [editTradeDescription, setEditTradeDescription] = useState('')
  const [savingEditTrade, setSavingEditTrade] = useState(false)
  const [tradeToDelete, setTradeToDelete] = useState(null)
  const [deletingTrade, setDeletingTrade] = useState(false)
  const [deleteTradeError, setDeleteTradeError] = useState('')

  const domainIconMap = {
    batiment: Wrench,
    beaute: Scissors,
    entretien: Brush,
    mecanique: Car,
    electronique: Tv,
    courses: ShoppingBag,
  }

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  // Fetch Services
  const fetchServices = async () => {
    setLoadingServices(true)
    setServicesError('')
    try {
      const res = await api.get('/admin/services')
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        setServices(res.data)
      } else {
        const backendMap = new Map((res?.data || []).map(s => [s.name.toLowerCase().trim(), s]))
        const merged = SERVICES_CATALOG.map(s => {
          const remote = backendMap.get(s.name.toLowerCase().trim())
          if (remote) {
            return {
              ...s,
              ...remote,
              base_price: remote.base_price || s.numericPrice,
              formatted_price: remote.formatted_price || s.formattedPrice
            }
          }
          return {
            ...s,
            is_active: true,
            base_price: s.numericPrice || parseFloat(s.base_price) || 0,
            formatted_price: s.formattedPrice
          }
        })
        const catalogNames = new Set(SERVICES_CATALOG.map(s => s.name.toLowerCase().trim()))
        const customServices = (res?.data || []).filter(s => !catalogNames.has(s.name.toLowerCase().trim()))
        setServices([...merged, ...customServices])
      }
    } catch (err) {
      console.warn("API Prestations indisponible, chargement du catalogue local :", err)
      setServices(SERVICES_CATALOG.map(s => ({
        ...s,
        is_active: true,
        base_price: s.numericPrice || parseFloat(s.base_price) || 0,
        formatted_price: s.formattedPrice
      })))
    } finally {
      setLoadingServices(false)
    }
  }

  // Fetch Trades
  const fetchTrades = async () => {
    setLoadingTrades(true)
    setTradesError('')
    try {
      const res = await api.get('/admin/trades')
      if (res?.data && Array.isArray(res.data)) {
        setTrades(res.data)
      }
    } catch (err) {
      console.warn("API Trades indisponible :", err)
      setTradesError("Impossible de charger les corps de métier depuis l'API.")
    } finally {
      setLoadingTrades(false)
    }
  }

  useEffect(() => {
    fetchServices()
    fetchTrades()
  }, [])

  const handleResetCatalog = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir synchroniser l'ensemble des 150 prestations officielles GoRéparr en base de données ?")) {
      return
    }
    setResettingCatalog(true)
    try {
      const res = await api.post('/admin/services/reset-catalog', {})
      showToast(res?.message || "Catalogue officiel synchronisé avec succès !")
      await fetchServices()
      await fetchTrades()
    } catch (err) {
      console.error("Erreur lors de la réinitialisation :", err)
      showToast("Catalogue rechargé en affichage local résilient.")
      fetchServices()
    } finally {
      setResettingCatalog(false)
    }
  }

  // Edit Service
  const handleOpenEdit = (service) => {
    setEditingService(service)
    setEditName(service.name)
    setEditCategory(service.category)
    const isQuote = Boolean(service.is_quote_required)
    setEditIsQuote(isQuote)
    setEditPrice(isQuote ? '' : (parseInt(service.base_price, 10) || ''))
    setEditEstTime(service.estimated_time || '')
    setEditDescription(service.description || '')
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editIsQuote && (!editPrice || isNaN(editPrice) || parseInt(editPrice, 10) <= 0)) {
      alert("Veuillez saisir un tarif numérique entier valide en FCFA.")
      return
    }

    setSavingEdit(true)
    try {
      const res = await api.put(`/admin/services/${editingService.id}`, {
        name: editName,
        category: editCategory,
        is_quote_required: editIsQuote,
        base_price: editIsQuote ? 0 : parseInt(editPrice, 10),
        estimated_time: editEstTime,
        description: editDescription
      })

      if (res?.data) {
        setServices(services.map(s => s.id === editingService.id ? res.data : s))
        setEditingService(null)
        showToast("Prestation et tarif mis à jour avec succès !")
        fetchTrades() // rafraîchir les compteurs de métiers
      }
    } catch (err) {
      alert(err.message || "Erreur lors de la mise à jour de la prestation.")
    } finally {
      setSavingEdit(false)
    }
  }

  const handleToggleActiveService = async (service) => {
    try {
      const res = await api.patch(`/admin/services/${service.id}/toggle-active`, {})
      if (res?.data) {
        setServices(services.map(s => s.id === service.id ? res.data : s))
        showToast(res.message || "Statut de la prestation modifié.")
      }
    } catch (err) {
      alert(err.message || "Impossible de changer le statut.")
    }
  }

  const handleDeleteService = async (service) => {
    if (!window.confirm(`Confirmez-vous la suppression de la prestation "${service.name}" ?`)) return

    try {
      await api.delete(`/admin/services/${service.id}`)
      setServices(services.filter(s => s.id !== service.id))
      showToast("Prestation supprimée avec succès.")
      fetchTrades()
    } catch (err) {
      alert(err.message || "Erreur lors de la suppression.")
    }
  }

  const handleCreateService = async (e) => {
    e.preventDefault()
    if (!newName.trim() || !newCategory.trim()) {
      alert("Veuillez remplir tous les champs obligatoires (domaine, corps de métier, intitulé).")
      return
    }

    if (!newIsQuote && (!newPrice || isNaN(newPrice) || parseInt(newPrice, 10) <= 0)) {
      alert("Veuillez renseigner un tarif numérique entier valide en FCFA, ou choisir l'option 'Sur devis'.")
      return
    }

    setSavingCreate(true)
    try {
      const res = await api.post('/admin/services', {
        domain: newDomain,
        category: newCategory.trim(),
        name: newName.trim(),
        is_quote_required: newIsQuote,
        base_price: newIsQuote ? 0 : parseInt(newPrice, 10),
        estimated_time: newEstTime.trim(),
        description: newDescription.trim()
      })

      if (res?.data) {
        setServices([res.data, ...services])
        setCreatingService(false)
        setNewName('')
        setNewCategory('')
        setNewPrice('')
        setNewIsQuote(false)
        setNewDescription('')
        showToast("Nouvelle prestation ajoutée avec succès au catalogue !")
        fetchTrades()
      }
    } catch (err) {
      alert(err.message || "Erreur lors de la création de la prestation.")
    } finally {
      setSavingCreate(false)
    }
  }

  // --- Trade Actions ---
  const handleCreateTrade = async (e) => {
    e.preventDefault()
    if (!newTradeName.trim()) {
      alert("Veuillez indiquer un intitulé pour ce corps de métier.")
      return
    }

    setSavingTrade(true)
    try {
      const res = await api.post('/admin/trades', {
        domain: newTradeDomain,
        name: newTradeName.trim(),
        description: newTradeDescription.trim() || null,
        is_active: true
      })

      if (res?.data) {
        setTrades([res.data, ...trades])
        setCreatingTrade(false)
        setNewTradeName('')
        setNewTradeDescription('')
        showToast("Nouveau corps de métier créé avec succès !")
      }
    } catch (err) {
      alert(err.message || "Erreur lors de la création du corps de métier.")
    } finally {
      setSavingTrade(false)
    }
  }

  const handleOpenEditTrade = (trade) => {
    setEditingTrade(trade)
    setEditTradeDomain(trade.domain)
    setEditTradeName(trade.name)
    setEditTradeDescription(trade.description || '')
  }

  const handleSaveEditTrade = async (e) => {
    e.preventDefault()
    if (!editTradeName.trim()) {
      alert("L'intitulé du corps de métier est obligatoire.")
      return
    }

    setSavingEditTrade(true)
    try {
      const res = await api.put(`/admin/trades/${editingTrade.id}`, {
        domain: editTradeDomain,
        name: editTradeName.trim(),
        description: editTradeDescription.trim() || null
      })

      if (res?.data) {
        setTrades(trades.map(t => t.id === editingTrade.id ? res.data : t))
        setEditingTrade(null)
        showToast("Corps de métier mis à jour (prestations synchronisées) !")
        fetchServices() // Rafraîchir les services au cas où leur catégorie a été renommée
      }
    } catch (err) {
      alert(err.message || "Erreur lors de la mise à jour du corps de métier.")
    } finally {
      setSavingEditTrade(false)
    }
  }

  const handleToggleActiveTrade = async (trade) => {
    try {
      const res = await api.patch(`/admin/trades/${trade.id}/toggle-active`, {})
      if (res?.data) {
        setTrades(trades.map(t => t.id === trade.id ? res.data : t))
        showToast(res.message || "Statut du corps de métier modifié.")
      }
    } catch (err) {
      alert(err.message || "Impossible de modifier le statut.")
    }
  }

  const getLinkedServicesForTrade = (trade) => {
    if (!trade) return []
    const targetName = String(trade.name || '').toLowerCase().trim()
    return services.filter(
      (s) =>
        (s.trade_id && trade.id && String(s.trade_id) === String(trade.id)) ||
        (s.domain === trade.domain && String(s.category || '').toLowerCase().trim() === targetName)
    )
  }

  const handleDeleteTrade = (trade) => {
    setDeleteTradeError('')
    setTradeToDelete(trade)
  }

  const confirmDeleteTradeCascade = async () => {
    if (!tradeToDelete || deletingTrade) return
    setDeletingTrade(true)
    setDeleteTradeError('')
    const linked = getLinkedServicesForTrade(tradeToDelete)

    try {
      let res
      try {
        res = await api.delete(`/admin/trades/${tradeToDelete.id}?cascade=1`)
      } catch (err) {
        if (linked.length > 0 && [400, 409, 422].includes(err?.status)) {
          await Promise.all(
            linked.filter((s) => s.id).map((s) => api.delete(`/admin/services/${s.id}`))
          )
          res = await api.delete(`/admin/trades/${tradeToDelete.id}`)
        } else {
          throw err
        }
      }

      const linkedIds = new Set(linked.map((s) => String(s.id)))
      const tradeNameLower = String(tradeToDelete.name || '').toLowerCase().trim()
      setTrades((prev) => prev.filter((t) => t.id !== tradeToDelete.id))
      setServices((prev) =>
        prev.filter(
          (s) =>
            !linkedIds.has(String(s.id)) &&
            !(
              s.domain === tradeToDelete.domain &&
              String(s.category || '').toLowerCase().trim() === tradeNameLower
            )
        )
      )
      setTradeToDelete(null)
      showToast(
        res?.message ||
          `Corps de métier supprimé avec ${linked.length} prestation(s) associée(s).`
      )
    } catch (err) {
      setDeleteTradeError(
        err.message ||
          'Impossible de supprimer ce métier et ses prestations associées.'
      )
    } finally {
      setDeletingTrade(false)
    }
  }

  // Filtered Services
  const filteredServices = services.filter(s => {
    const matchDomain = selectedDomainFilter === 'Tous' || s.domain === selectedDomainFilter
    const q = searchQuery.toLowerCase().trim()
    const matchSearch = !q || 
      s.name.toLowerCase().includes(q) || 
      s.category.toLowerCase().includes(q) ||
      (s.description && s.description.toLowerCase().includes(q))
    return matchDomain && matchSearch
  })

  // Filtered Trades
  const filteredTrades = trades.filter(t => {
    const matchDomain = tradeDomainFilter === 'Tous' || t.domain === tradeDomainFilter
    const q = tradeSearch.toLowerCase().trim()
    const matchSearch = !q ||
      t.name.toLowerCase().includes(q) ||
      (t.description && t.description.toLowerCase().includes(q))
    return matchDomain && matchSearch
  })

  // Métiers disponibles pour le domaine sélectionné dans la création de service
  const availableTradesForNewService = trades
    .filter(t => t.domain === newDomain && t.is_active)
    .map(t => t.name)

  return (
    <div className="space-y-6 text-left">
      
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Catalogue & Corps de Métier</h1>
          <p className="text-xs text-slate-500 mt-1">
            Gérez les tarifs des prestations en FCFA et administrez la nomenclature officielle des corps de métier.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {activeTab === 'services' && (
            <>
              <button
                onClick={handleResetCatalog}
                disabled={resettingCatalog}
                title="Synchroniser le catalogue officiel de 150 prestations"
                className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${resettingCatalog ? 'animate-spin' : ''}`} />
                <span>{resettingCatalog ? 'Synchronisation...' : 'Synchroniser 150 prestations'}</span>
              </button>

              <button
                onClick={() => setCreatingService(true)}
                className="px-5 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter une prestation</span>
              </button>
            </>
          )}

          {activeTab === 'trades' && (
            <button
              onClick={() => setCreatingTrade(true)}
              className="px-5 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Créer un corps de métier</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('services')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === 'services'
              ? 'bg-[#0E3864] text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Prestations & Tarifs ({services.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('trades')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
            activeTab === 'trades'
              ? 'bg-[#0E3864] text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Corps de Métier ({trades.length})</span>
        </button>
      </div>

      {/* ===================== TAB 1: PRESTATIONS ===================== */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          {/* Search & Domain Filter Toolbar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Domain selector tabs */}
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
              <button
                onClick={() => setSelectedDomainFilter('Tous')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  selectedDomainFilter === 'Tous'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tous ({services.length})
              </button>
              {DOMAINS_CONFIG.map((d) => {
                const count = services.filter(s => s.domain === d.id).length
                return (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDomainFilter(d.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                      selectedDomainFilter === d.id
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.name.split(',')[0]} ({count})
                  </button>
                )
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrer une prestation..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 font-medium"
              />
            </div>
          </div>

          {/* Table of Services */}
          {loadingServices ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
              <RotateCcw className="w-6 h-6 animate-spin text-orange-500 mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-medium">Chargement des prestations...</p>
            </div>
          ) : servicesError ? (
            <div className="bg-amber-50 p-6 rounded-3xl border border-amber-200 text-amber-900 text-xs flex items-center justify-between">
              <span>{servicesError}</span>
              <button onClick={fetchServices} className="font-bold underline">Réessayer</button>
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
              <p className="text-xs font-bold text-slate-700">Aucune prestation ne correspond à vos filtres.</p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3.5 px-4">Prestation</th>
                      <th className="py-3.5 px-4">Corps de métier</th>
                      <th className="py-3.5 px-4">Tarif (FCFA)</th>
                      <th className="py-3.5 px-4">Temps Estimé</th>
                      <th className="py-3.5 px-4">Statut</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredServices.map((srv) => (
                      <tr key={srv.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-extrabold text-slate-900 max-w-xs">
                          <div>{srv.name}</div>
                          {srv.description && (
                            <div className="text-[10px] text-slate-400 font-normal truncate mt-0.5">{srv.description}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-bold">
                            {srv.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {srv.is_quote_required ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black bg-amber-50 text-amber-800 border border-amber-200">
                              <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span>Sur devis</span>
                            </span>
                          ) : (
                            <span className="font-black text-emerald-600 text-sm">
                              {srv.formatted_price || Math.round(Number(srv.base_price)).toLocaleString('fr-FR') + ' FCFA'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-medium">
                          {srv.estimated_time || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => handleToggleActiveService(srv)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                              srv.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            {srv.is_active ? 'Actif' : 'Désactivé'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(srv)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                              title="Modifier le tarif / infos"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteService(srv)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Supprimer la prestation"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: CORPS DE MÉTIER ===================== */}
      {activeTab === 'trades' && (
        <div className="space-y-6">
          {/* Search & Domain Filter Toolbar for Trades */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
              <button
                onClick={() => setTradeDomainFilter('Tous')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  tradeDomainFilter === 'Tous'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tous ({trades.length})
              </button>
              {DOMAINS_CONFIG.map((d) => {
                const count = trades.filter(t => t.domain === d.id).length
                return (
                  <button
                    key={d.id}
                    onClick={() => setTradeDomainFilter(d.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                      tradeDomainFilter === d.id
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.name.split(',')[0]} ({count})
                  </button>
                )
              })}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={tradeSearch}
                onChange={(e) => setTradeSearch(e.target.value)}
                placeholder="Filtrer un corps de métier..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 font-medium"
              />
            </div>
          </div>

          {/* Table of Trades */}
          {loadingTrades ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
              <RotateCcw className="w-6 h-6 animate-spin text-orange-500 mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-medium">Chargement des corps de métier...</p>
            </div>
          ) : tradesError ? (
            <div className="bg-amber-50 p-6 rounded-3xl border border-amber-200 text-amber-900 text-xs flex items-center justify-between">
              <span>{tradesError}</span>
              <button onClick={fetchTrades} className="font-bold underline">Réessayer</button>
            </div>
          ) : filteredTrades.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
              <p className="text-xs font-bold text-slate-700">Aucun corps de métier trouvé.</p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3.5 px-4">Corps de Métier</th>
                      <th className="py-3.5 px-4">Domaine d'activité</th>
                      <th className="py-3.5 px-4">Prestations liées</th>
                      <th className="py-3.5 px-4">Artisans inscrits</th>
                      <th className="py-3.5 px-4">Statut</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredTrades.map((tr) => (
                      <tr key={tr.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-extrabold text-slate-900 max-w-xs">
                          <div>{tr.name}</div>
                          {tr.description && (
                            <div className="text-[10px] text-slate-400 font-normal truncate mt-0.5">{tr.description}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="capitalize bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[10px] font-bold">
                            {tr.domain}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-black text-[#0E3864] bg-blue-50 px-2.5 py-0.5 rounded-full text-[11px]">
                            {tr.services_count ?? 0}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-black text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full text-[11px]">
                            {tr.artisans_count ?? 0}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => handleToggleActiveTrade(tr)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                              tr.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            {tr.is_active ? 'Actif' : 'Désactivé'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditTrade(tr)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                              title="Modifier le métier"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTrade(tr)}
                              className="px-2.5 py-1.5 rounded-lg text-red-600 bg-red-50/70 hover:bg-red-100 transition-colors inline-flex items-center gap-1 text-[11px] font-bold"
                              title="Supprimer le métier et toutes ses prestations liées"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Supprimer</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================== MODAL: EDIT SERVICE ===================== */}
      {editingService && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">Modifier la Prestation</h3>
              <button 
                onClick={() => setEditingService(null)} 
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nom de la prestation
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  required
                />
              </div>

              {/* Mode de Tarification : Entier FCFA ou Sur devis */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Mode de Tarification <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditIsQuote(false)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      !editIsQuote
                        ? 'bg-[#0E3864] text-white border-[#0E3864] shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Tarif Fixe (Entier FCFA)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditIsQuote(true)
                      setEditPrice('')
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      editIsQuote
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Sur devis</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Corps de métier
                  </label>
                  <input
                    type="text"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    {editIsQuote ? 'Tarification' : 'Tarif entier en FCFA'} <span className="text-red-500">*</span>
                  </label>
                  {editIsQuote ? (
                    <div className="px-4 py-2.5 bg-amber-50/70 border border-amber-200 rounded-xl text-xs font-bold text-amber-800 flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Déterminé sur devis</span>
                    </div>
                  ) : (
                    <input
                      type="number"
                      step="1"
                      min="100"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      placeholder="Ex: 5000"
                      className="w-full px-4 py-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-sm font-black text-emerald-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      required
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Temps d'intervention estimé
                </label>
                <input
                  type="text"
                  value={editEstTime}
                  onChange={(e) => setEditEstTime(e.target.value)}
                  placeholder="Ex: 30-45 min, 1h-2h"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description de la prestation
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingEdit ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Enregistrer les modifications</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: CREATE SERVICE ===================== */}
      {creatingService && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">Ajouter une Prestation au Répertoire</h3>
              <button 
                onClick={() => setCreatingService(false)} 
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateService} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Grand Domaine d'intervention
                </label>
                <select
                  value={newDomain}
                  onChange={(e) => {
                    setNewDomain(e.target.value)
                    setNewCategory('')
                  }}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                >
                  {DOMAINS_CONFIG.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {/* Mode de Tarification : Entier FCFA ou Sur devis */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Mode de Tarification <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setNewIsQuote(false)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      !newIsQuote
                        ? 'bg-[#0E3864] text-white border-[#0E3864] shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Tarif Fixe (Entier FCFA)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewIsQuote(true)
                      setNewPrice('')
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      newIsQuote
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Sur devis</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Corps de métier <span className="text-red-500">*</span>
                  </label>
                  {availableTradesForNewService.length > 0 ? (
                    <div className="space-y-1.5">
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                        required
                      >
                        <option value="">Sélectionner un métier...</option>
                        {availableTradesForNewService.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="Ex: Électricité"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                      required
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    {newIsQuote ? 'Tarification' : 'Tarif entier en FCFA'} <span className="text-red-500">*</span>
                  </label>
                  {newIsQuote ? (
                    <div className="px-4 py-2.5 bg-amber-50/70 border border-amber-200 rounded-xl text-xs font-bold text-amber-800 flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Déterminé sur devis</span>
                    </div>
                  ) : (
                    <input
                      type="number"
                      step="1"
                      min="100"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="Ex: 3500"
                      className="w-full px-4 py-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-sm font-black text-emerald-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      required
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nom exact de la prestation <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Pose de ventilateur au plafond"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Temps moyen estimé
                </label>
                <input
                  type="text"
                  value={newEstTime}
                  onChange={(e) => setNewEstTime(e.target.value)}
                  placeholder="Ex: 30-45 min"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description détaillée
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Précisions sur la nature des travaux compris dans ce tarif..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatingService(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingCreate}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingCreate ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Ajouter la prestation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: CREATE TRADE ===================== */}
      {creatingTrade && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">Nouveau Corps de Métier</h3>
              <button 
                onClick={() => setCreatingTrade(false)} 
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTrade} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Grand Domaine d'intervention <span className="text-red-500">*</span>
                </label>
                <select
                  value={newTradeDomain}
                  onChange={(e) => setNewTradeDomain(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                >
                  {DOMAINS_CONFIG.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Intitulé du Corps de Métier <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={newTradeName}
                  onChange={(e) => setNewTradeName(e.target.value)}
                  placeholder="Ex: Froid & Climatisation, Électricité Bâtiment"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description / Périmètre d'intervention
                </label>
                <textarea
                  rows={3}
                  value={newTradeDescription}
                  onChange={(e) => setNewTradeDescription(e.target.value)}
                  placeholder="Précisez les qualifications ou les missions types de ce métier..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatingTrade(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingTrade}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingTrade ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Créer le corps de métier</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: EDIT TRADE ===================== */}
      {editingTrade && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-slate-900 text-base">Modifier le Corps de Métier</h3>
              <button 
                onClick={() => setEditingTrade(null)} 
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTrade} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Grand Domaine d'intervention
                </label>
                <select
                  value={editTradeDomain}
                  onChange={(e) => setEditTradeDomain(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                >
                  {DOMAINS_CONFIG.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Intitulé du Corps de Métier <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editTradeName}
                  onChange={(e) => setEditTradeName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  required
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Note : Renommer ce corps de métier mettra à jour en cascade toutes les prestations et tous les artisans rattachés.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description / Périmètre d'intervention
                </label>
                <textarea
                  rows={3}
                  value={editTradeDescription}
                  onChange={(e) => setEditTradeDescription(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTrade(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingEditTrade}
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingEditTrade ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Enregistrer les modifications</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: CASCADE DELETE TRADE ===================== */}
      {tradeToDelete && (() => {
        const linked = getLinkedServicesForTrade(tradeToDelete)
        return (
          <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base">
                      Supprimer le métier &amp; prestations
                    </h3>
                    <p className="text-xs text-slate-500">{tradeToDelete.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTradeToDelete(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-1.5">
                <p className="font-bold">Action irréversible en cascade :</p>
                <p>
                  Cette suppression effacera le métier <strong>{tradeToDelete.name}</strong> ainsi que{' '}
                  <strong>{linked.length} prestation(s)</strong> rattachée(s).
                  {(tradeToDelete.artisans_count ?? 0) > 0 && (
                    <span> ({tradeToDelete.artisans_count} artisan(s) concerné(s))</span>
                  )}
                </p>
              </div>

              {deleteTradeError && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                  {deleteTradeError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTradeToDelete(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={deletingTrade}
                  onClick={confirmDeleteTradeCascade}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-md flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>
                    {deletingTrade
                      ? 'Suppression...'
                      : `Supprimer métier + ${linked.length} prestation(s)`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )
      })()}

    </div>
  )
}
