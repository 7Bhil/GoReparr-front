import { useState, useEffect } from 'react'
import { 
  Users, 
  Search, 
  MapPin, 
  Phone, 
  Mail, 
  CheckCircle2
} from 'lucide-react'
import { api } from '@/services/api'

export default function AdminUsers() {
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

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
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Répertoire des Utilisateurs Inscrits</h1>
          <p className="text-xs text-slate-500 mt-1">Consultez et gérez les comptes particuliers, artisans et administrateurs enregistrés sur GoRéparr.</p>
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
                  <th className="p-4">Date d'inscription</th>
                  <th className="p-4 text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((userItem) => (
                  <tr key={userItem.id} className="hover:bg-slate-50/60 transition-colors">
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
                    <td className="p-4 font-mono text-slate-500 text-[11px]">
                      {userItem.created_at ? new Date(userItem.created_at).toLocaleDateString('fr-FR') : 'Compte actif'}
                    </td>
                    <td className="p-4 text-right">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Actif
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
