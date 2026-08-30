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
  AlertCircle
} from 'lucide-react'
import { api } from '@/services/api'

export default function AdminUsers() {
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionNotice, setActionNotice] = useState(null)
  const [processingId, setProcessingId] = useState(null)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await api.get('/admin/users')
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
      
      setUsers(prev => prev.map(u => u.id === userItem.id ? { ...u, is_suspended: !u.is_suspended } : u))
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

    if (!window.confirm(`⚠️ ATTENTION: Voulez-vous supprimer DÉFINITIVEMENT le compte de ${userItem.name} (${userItem.email}) ? Cette action est irréversible.`)) {
      return
    }

    setProcessingId(userItem.id)
    try {
      const res = await api.delete(`/admin/users/${userItem.id}`)
      setActionNotice({ type: 'success', message: res.message || `Le compte a été supprimé.` })
      setUsers(prev => prev.filter(u => u.id !== userItem.id))
    } catch (err) {
      setActionNotice({ type: 'error', message: err.message || "Impossible de supprimer cet utilisateur." })
    } finally {
      setProcessingId(null)
    }
  }

  const filteredUsers = users.filter(u => {
    const name = u.name || ''
    const email = u.email || ''
    const phone = u.phone || ''
    return name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           email.toLowerCase().includes(searchQuery.toLowerCase()) ||
           phone.includes(searchQuery)
  })

  return (
    <div className="space-y-6 text-left">
      
      {/* Title & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Gestion des Utilisateurs</h1>
          <p className="text-xs text-slate-500 mt-1">Consultez, modérez, bloquez ou supprimez les comptes utilisateurs sur GoRéparr.</p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher nom, email..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
        </div>
      </div>

      {/* Action Banner Notice */}
      {actionNotice && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold ${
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
          <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
            Chargement des utilisateurs inscrits...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-extrabold text-slate-700">Aucun utilisateur trouvé</p>
            <p className="text-[11px] text-slate-400">Les nouvelles inscriptions apparaîtront ici.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Utilisateur</th>
                  <th className="p-4">Coordonnées</th>
                  <th className="p-4">Rôle</th>
                  <th className="p-4">Commandes</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Actions Modération</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((userItem) => {
                  const isBlocked = Boolean(userItem.is_suspended)
                  const isAdminUser = userItem.role === 'admin' || userItem.id === 1
                  const isProcessing = processingId === userItem.id

                  return (
                    <tr key={userItem.id} className={`transition-colors ${isBlocked ? 'bg-red-50/30' : 'hover:bg-slate-50/60'}`}>
                      <td className="p-4">
                        <p className="font-extrabold text-slate-900">{userItem.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">USR-{userItem.id}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-slate-400" /> {userItem.email}
                        </p>
                        {userItem.phone && (
                          <p className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5 font-mono">
                            <Phone className="w-3 h-3 text-slate-400" /> {userItem.phone}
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
                        <p className="font-extrabold text-slate-900">{userItem.orders_count || 0} commande(s)</p>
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
                      <td className="p-4 text-right">
                        {isAdminUser ? (
                          <span className="text-[10px] text-slate-400 italic">Compte Admin (Protégé)</span>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            {/* Block / Unblock Button */}
                            <button
                              onClick={() => handleToggleBlock(userItem)}
                              disabled={isProcessing}
                              title={isBlocked ? "Débloquer cet utilisateur" : "Bloquer / Suspendre cet utilisateur"}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                                isBlocked 
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200' 
                                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                              } disabled:opacity-50`}
                            >
                              {isBlocked ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Débloquer
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3.5 h-3.5 text-amber-600" /> Bloquer
                                </>
                              )}
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => handleDeleteUser(userItem)}
                              disabled={isProcessing}
                              title="Supprimer définitivement ce compte"
                              className="p-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
