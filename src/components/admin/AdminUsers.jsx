import { useState, useEffect } from 'react'
import { 
  Users, 
  Search, 
  Phone, 
  Mail, 
  CheckCircle2,
  Ban,
  Trash2,
  ShieldAlert,
  AlertCircle,
  Filter,
  Eye,
  X,
  Calendar,
  MapPin,
  Star,
  ShoppingBag,
  Award,
  MessageSquare,
  ChevronRight,
  Shield
} from 'lucide-react'
import { api } from '@/services/api'

export default function AdminUsers() {
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all') // 'all', 'client', 'artisan', 'admin'
  const [statusFilter, setStatusFilter] = useState('all') // 'all', 'active', 'suspended'
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionNotice, setActionNotice] = useState(null)
  const [processingId, setProcessingId] = useState(null)
  const [selectedUser, setSelectedUser] = useState(null)
  const [showCreateWholesaler, setShowCreateWholesaler] = useState(false)
  const [creatingWholesaler, setCreatingWholesaler] = useState(false)
  const [wholesalerForm, setWholesalerForm] = useState({ name: '', email: '', phone: '', password: '' })

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/users?per_page=200')
      const list = Array.isArray(res) ? res : (res.data || [])
      setUsers(list)
    } catch (err) {
      console.warn('[AdminUsers] Error loading users:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const handleCreateWholesaler = async (e) => {
    e.preventDefault()
    if (creatingWholesaler) return
    setCreatingWholesaler(true)
    setActionNotice(null)
    try {
      const res = await api.post('/admin/users', {
        name: wholesalerForm.name.trim(),
        email: wholesalerForm.email.trim(),
        phone: wholesalerForm.phone.trim(),
        password: wholesalerForm.password,
        role: 'wholesaler',
      })
      setActionNotice({ type: 'success', message: res.message || 'Compte grossiste créé avec succès.' })
      setWholesalerForm({ name: '', email: '', phone: '', password: '' })
      setShowCreateWholesaler(false)
      await fetchUsers()
    } catch (err) {
      setActionNotice({ type: 'error', message: err.message || 'Impossible de créer le compte grossiste.' })
    } finally {
      setCreatingWholesaler(false)
    }
  }

  const handleToggleBlock = async (userItem) => {
    if (userItem.role === 'admin' || userItem.id === 1) {
      alert("Le compte Administrateur principal ne peut pas être bloqué.")
      return
    }

    const actionText = userItem.is_suspended ? 'débloquer' : 'bloquer'
    if (!window.confirm(`Voulez-vous vraiment ${actionText} le compte de ${userItem.name} ?`)) {
      return
    }

    setProcessingId(userItem.id)
    try {
      const res = await api.patch(`/admin/users/${userItem.id}/toggle-block`)
      setActionNotice({ type: 'success', message: res.message || `Statut du compte mis à jour.` })
      
      const updatedSuspended = !userItem.is_suspended
      setUsers(prev => prev.map(u => u.id === userItem.id ? { ...u, is_suspended: updatedSuspended } : u))
      
      if (selectedUser?.id === userItem.id) {
        setSelectedUser(prev => ({ ...prev, is_suspended: updatedSuspended }))
      }
    } catch (err) {
      setActionNotice({ type: 'error', message: err.message || "Impossible de modifier le statut de cet utilisateur." })
    } finally {
      setProcessingId(null)
    }
  }

  const handleDeleteUser = async (userItem) => {
    if (userItem.role === 'admin' || userItem.id === 1) {
      alert("Le compte Administrateur principal ne peut pas être supprimé.")
      return
    }

    if (!window.confirm(`ATTENTION : Voulez-vous supprimer DÉFINITIVEMENT le compte de ${userItem.name} (${userItem.email}) ? Cette action est irréversible.`)) {
      return
    }

    setProcessingId(userItem.id)
    try {
      const res = await api.delete(`/admin/users/${userItem.id}`)
      setActionNotice({ type: 'success', message: res.message || `Le compte a été supprimé.` })
      setUsers(prev => prev.filter(u => u.id !== userItem.id))
      if (selectedUser?.id === userItem.id) {
        setSelectedUser(null)
      }
    } catch (err) {
      setActionNotice({ type: 'error', message: err.message || "Impossible de supprimer cet utilisateur." })
    } finally {
      setProcessingId(null)
    }
  }

  // Filtered Users Logic
  const filteredUsers = users.filter(u => {
    const name = u.name || ''
    const email = u.email || ''
    const phone = u.phone || ''
    
    // Search match
    const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          phone.includes(searchQuery)

    // Role match
    const matchesRole = roleFilter === 'all' || u.role === roleFilter

    // Status match
    const isSuspended = Boolean(u.is_suspended)
    const matchesStatus = statusFilter === 'all' || 
                          (statusFilter === 'active' && !isSuspended) ||
                          (statusFilter === 'suspended' && isSuspended)

    return matchesSearch && matchesRole && matchesStatus
  })

  // Role counters
  const counts = {
    all: users.length,
    client: users.filter(u => u.role === 'client').length,
    artisan: users.filter(u => u.role === 'artisan').length,
    admin: users.filter(u => u.role === 'admin').length,
    suspended: users.filter(u => u.is_suspended).length
  }

  return (
    <div className="space-y-6 text-left relative">
      
      {/* Title & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-orange-500" /> Gestion des Utilisateurs
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Recherchez, filtrez et gérez en détail tous les comptes membres de la plateforme.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher nom, email, tél..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 shadow-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowCreateWholesaler((prev) => !prev)}
            className="px-4 py-2.5 rounded-2xl bg-[#0E3864] hover:bg-slate-800 text-white text-xs font-extrabold whitespace-nowrap"
          >
            + Compte grossiste
          </button>
        </div>
      </div>

      {showCreateWholesaler && (
        <form onSubmit={handleCreateWholesaler} className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900">Créer un compte portail Grossistes</h2>
            <button type="button" onClick={() => setShowCreateWholesaler(false)} className="text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Le grossiste se connectera sur <strong>/grossiste</strong> avec cet email et ce mot de passe. Mot de passe fort obligatoire (12+ caractères, majuscule, minuscule, chiffre, symbole).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required type="text" placeholder="Nom du magasin / magasinier" value={wholesalerForm.name}
              onChange={(e) => setWholesalerForm((p) => ({ ...p, name: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" />
            <input required type="email" placeholder="Email de connexion" value={wholesalerForm.email}
              onChange={(e) => setWholesalerForm((p) => ({ ...p, email: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" />
            <input required type="tel" placeholder="Téléphone (+229...)" value={wholesalerForm.phone}
              onChange={(e) => setWholesalerForm((p) => ({ ...p, phone: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" />
            <input required type="password" placeholder="Mot de passe fort" value={wholesalerForm.password}
              onChange={(e) => setWholesalerForm((p) => ({ ...p, password: e.target.value }))}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" />
          </div>
          <button type="submit" disabled={creatingWholesaler}
            className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold disabled:opacity-50">
            {creatingWholesaler ? 'Création...' : 'Créer le compte grossiste'}
          </button>
        </form>
      )}

      {/* Filter Tabs & Selectors Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Role Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'Tous', count: counts.all },
            { id: 'client', label: 'Clients', count: counts.client },
            { id: 'artisan', label: 'Artisans', count: counts.artisan },
            { id: 'admin', label: 'Admins', count: counts.admin },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                roleFilter === tab.id 
                  ? 'bg-slate-900 text-white shadow-sm' 
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 text-[10px] rounded-md font-mono ${
                roleFilter === tab.id ? 'bg-slate-800 text-orange-400' : 'bg-slate-200 text-slate-700'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Status Filter Selector */}
        <div className="flex items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100 shrink-0">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs font-bold text-slate-500">Statut :</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          >
            <option value="all">Tous les statuts ({counts.all})</option>
            <option value="active">Actifs uniquement ({counts.all - counts.suspended})</option>
            <option value="suspended">Suspendus / Bloqués ({counts.suspended})</option>
          </select>
        </div>

      </div>

      {/* Action Banner Notice */}
      {actionNotice && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold animate-in fade-in duration-200 ${
          actionNotice.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center gap-2">
            {actionNotice.type === 'error' ? <AlertCircle className="w-4 h-4 text-red-500" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span>{actionNotice.message}</span>
          </div>
          <button 
            onClick={() => setActionNotice(null)}
            className="text-slate-400 hover:text-slate-600 underline font-normal"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Users Table Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400 animate-pulse">
            Chargement des utilisateurs...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-extrabold text-slate-700">Aucun utilisateur ne correspond à votre recherche</p>
            <p className="text-[11px] text-slate-400">Essayez de modifier vos filtres de recherche ou de rôle.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Utilisateur</th>
                  <th className="p-4">Coordonnées</th>
                  <th className="p-4">Rôle</th>
                  <th className="p-4">Activité</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((userItem) => {
                  const isBlocked = Boolean(userItem.is_suspended)
                  const isAdminUser = userItem.role === 'admin' || userItem.id === 1
                  const isProcessing = processingId === userItem.id

                  return (
                    <tr 
                      key={userItem.id} 
                      onClick={() => setSelectedUser(userItem)}
                      className={`transition-colors cursor-pointer ${
                        selectedUser?.id === userItem.id 
                          ? 'bg-orange-50/50 border-l-4 border-l-orange-500' 
                          : isBlocked ? 'bg-red-50/30 hover:bg-red-50/60' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-2xl flex items-center justify-center font-black text-xs shrink-0 ${
                            userItem.role === 'admin' ? 'bg-purple-600 text-white' :
                            userItem.role === 'artisan' ? 'bg-orange-500 text-white' : 'bg-slate-900 text-white'
                          }`}>
                            {userItem.name ? userItem.name.substring(0, 2).toUpperCase() : 'US'}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-900 hover:text-orange-600 transition-colors flex items-center gap-1.5">
                              {userItem.name}
                              <ChevronRight className="w-3 h-3 text-slate-300" />
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono">USR-{userItem.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" /> {userItem.email}
                        </p>
                        {userItem.phone && (
                          <p className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5 font-mono">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" /> {userItem.phone}
                          </p>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          userItem.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                          userItem.role === 'artisan' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {userItem.role}
                        </span>
                      </td>
                      <td className="p-4">
                        <p className="font-extrabold text-slate-900 flex items-center gap-1">
                          <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                          {userItem.orders_count || 0} commande(s)
                        </p>
                      </td>
                      <td className="p-4">
                        {isBlocked ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200 inline-flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3 text-red-600" /> Suspendu
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Actif
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {/* Details Button */}
                          <button
                            onClick={() => setSelectedUser(userItem)}
                            className="p-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
                            title="Voir la fiche détaillée"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {!isAdminUser && (
                            <>
                              {/* Block / Unblock Button */}
                              <button
                                onClick={() => handleToggleBlock(userItem)}
                                disabled={isProcessing}
                                title={isBlocked ? "Débloquer cet utilisateur" : "Bloquer cet utilisateur"}
                                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all ${
                                  isBlocked 
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200' 
                                    : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                                } disabled:opacity-50`}
                              >
                                {isBlocked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5 text-amber-600" />}
                              </button>

                              {/* Delete Button */}
                              <button
                                onClick={() => handleDeleteUser(userItem)}
                                disabled={isProcessing}
                                title="Supprimer ce compte"
                                className="p-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* USER DETAILS SLIDE-OVER DRAWER MODAL */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white h-full shadow-2xl overflow-y-auto p-6 sm:p-8 space-y-6 flex flex-col justify-between animate-in slide-in-from-right duration-300">
            
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-orange-500" />
                  <h2 className="font-black text-slate-900 text-lg">Fiche Utilisateur</h2>
                </div>
                <button 
                  onClick={() => setSelectedUser(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User Avatar & Key Header Info */}
              <div className="bg-slate-900 text-white p-6 rounded-3xl space-y-4 relative overflow-hidden">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shadow-md shrink-0 ${
                    selectedUser.role === 'admin' ? 'bg-purple-600' :
                    selectedUser.role === 'artisan' ? 'bg-orange-500' : 'bg-emerald-600'
                  }`}>
                    {selectedUser.name ? selectedUser.name.substring(0, 2).toUpperCase() : 'US'}
                  </div>
                  <div>
                    <h3 className="font-extrabold text-white text-lg leading-tight">{selectedUser.name}</h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">Réf ID: USR-{selectedUser.id}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        selectedUser.role === 'admin' ? 'bg-purple-500/30 text-purple-300 border border-purple-500/40' :
                        selectedUser.role === 'artisan' ? 'bg-orange-500/30 text-orange-300 border border-orange-500/40' : 'bg-blue-500/30 text-blue-300 border border-blue-500/40'
                      }`}>
                        {selectedUser.role}
                      </span>
                      {selectedUser.is_suspended ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/30 text-red-300 border border-red-500/40">
                          Bloqué
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-500/40">
                          Compte Actif
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Info Sections */}
              <div className="space-y-4 text-xs">
                
                {/* Contact Info Card */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                  <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">Coordonnées de contact</h4>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="text-slate-500 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> Email</span>
                      <a href={`mailto:${selectedUser.email}`} className="font-bold text-orange-600 hover:underline">{selectedUser.email}</a>
                    </div>

                    <div className="flex items-center justify-between text-slate-700">
                      <span className="text-slate-500 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> Téléphone</span>
                      {selectedUser.phone ? (
                        <a href={`tel:${selectedUser.phone}`} className="font-mono font-bold text-slate-900 hover:underline">{selectedUser.phone}</a>
                      ) : (
                        <span className="text-slate-400 italic">Non renseigné</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-slate-700 pt-1">
                      <span className="text-slate-500 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-slate-400" /> Localisation</span>
                      <span className="font-semibold text-slate-800">
                        {selectedUser.commune || selectedUser.department ? (
                          [selectedUser.commune, selectedUser.department].filter(Boolean).join(' • ')
                        ) : (
                          selectedUser.city || 'Non renseignée'
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Account Activity Stats */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                  <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">Activité & Historique</h4>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase">Commandes Passées</span>
                      <span className="text-base font-black text-slate-900 mt-0.5 block">{selectedUser.orders_count || 0}</span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase">Date d'inscription</span>
                      <span className="text-xs font-extrabold text-slate-900 mt-1 block">
                        {selectedUser.created_at ? new Date(selectedUser.created_at).toLocaleDateString('fr-FR') : 'Récemment'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Role Specific Details if Artisan */}
                {selectedUser.role === 'artisan' && (
                  <div className="bg-orange-50/50 p-4 rounded-2xl border border-orange-200/80 space-y-2">
                    <h4 className="font-extrabold text-orange-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-orange-600" /> Information Spéciale Artisan
                    </h4>
                    <p className="text-xs text-slate-700">
                      Cet utilisateur est enregistré en tant qu'artisan certifié GoRéparr. Il peut recevoir des interventions et effectuer des retraits Mobile Money.
                    </p>
                  </div>
                )}

              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              {selectedUser.role !== 'admin' && selectedUser.id !== 1 ? (
                <>
                  <button
                    onClick={() => handleToggleBlock(selectedUser)}
                    disabled={processingId === selectedUser.id}
                    className={`w-full py-3 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-2 transition-all ${
                      selectedUser.is_suspended 
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md' 
                        : 'bg-amber-500 hover:bg-amber-600 text-white shadow-md'
                    }`}
                  >
                    {selectedUser.is_suspended ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Débloquer le compte utilisateur
                      </>
                    ) : (
                      <>
                        <Ban className="w-4 h-4" /> Bloquer / Suspendre cet utilisateur
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleDeleteUser(selectedUser)}
                    disabled={processingId === selectedUser.id}
                    className="w-full py-2.5 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 font-extrabold text-xs border border-red-200 transition-all flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" /> Supprimer définitivement ce compte
                  </button>
                </>
              ) : (
                <div className="p-3 bg-purple-50 rounded-xl text-center text-xs font-extrabold text-purple-800 border border-purple-200">
                  Compte Administrateur Protégé
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
