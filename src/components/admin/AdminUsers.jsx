import { useState } from 'react'
import { 
  Users, 
  Search, 
  MapPin, 
  ShoppingBag, 
  Phone, 
  Mail, 
  Calendar,
  CheckCircle2
} from 'lucide-react'

export default function AdminUsers() {
  const [searchQuery, setSearchQuery] = useState('')

  const users = [
    {
      id: 'USR-8801',
      name: 'Aubin Houessou',
      email: 'aubin.houessou@gmail.com',
      phone: '+229 97 12 34 56',
      city: 'Porto-Novo (Djassin)',
      totalOrders: 14,
      totalSpent: '185 000 FCFA',
      signupDate: '15 Jan 2025',
      status: 'Actif'
    },
    {
      id: 'USR-8802',
      name: 'Syntyche Ahouandjinou',
      email: 'syntyche.a@yahoo.fr',
      phone: '+229 61 23 45 67',
      city: 'Porto-Novo (Ouando)',
      totalOrders: 8,
      totalSpent: '92 000 FCFA',
      signupDate: '02 Fév 2025',
      status: 'Actif'
    },
    {
      id: 'USR-8803',
      name: 'Jean-Baptiste Hounkponou',
      email: 'jb.hounkponou@hotmail.com',
      phone: '+229 94 88 77 66',
      city: 'Porto-Novo (Akonaboè)',
      totalOrders: 5,
      totalSpent: '65 000 FCFA',
      signupDate: '12 Mar 2025',
      status: 'Actif'
    },
    {
      id: 'USR-8804',
      name: 'Brice Agbossou',
      email: 'brice.agbossou@gmail.com',
      phone: '+229 94 99 88 77',
      city: 'Porto-Novo (Avakpa)',
      totalOrders: 2,
      totalSpent: '15 000 FCFA',
      signupDate: '10 Août 2026',
      status: 'Actif'
    }
  ]

  const filteredUsers = users.filter(u => {
    return u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
           u.phone.includes(searchQuery)
  })

  return (
    <div className="space-y-6 text-left">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Répertoire des Clients Inscrits</h1>
          <p className="text-xs text-slate-500 mt-1">Consultez et gérez les comptes particuliers et entreprises enregistrés sur GoRéparr.</p>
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
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                <th className="p-4">Client & Identifiant</th>
                <th className="p-4">Coordonnées</th>
                <th className="p-4">Localisation</th>
                <th className="p-4">Commandes & Dépenses</th>
                <th className="p-4">Date d'inscription</th>
                <th className="p-4 text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-4">
                    <p className="font-extrabold text-slate-900">{user.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{user.id}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-slate-400" /> {user.email}
                    </p>
                    <p className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5 font-mono">
                      <Phone className="w-3 h-3 text-slate-400" /> {user.phone}
                    </p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-slate-700 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-orange-500" /> {user.city}
                    </p>
                  </td>
                  <td className="p-4">
                    <p className="font-extrabold text-slate-900">{user.totalOrders} interventions</p>
                    <span className="text-[10px] text-slate-400 font-semibold block">{user.totalSpent}</span>
                  </td>
                  <td className="p-4 font-mono text-slate-500 text-[11px]">
                    {user.signupDate}
                  </td>
                  <td className="p-4 text-right">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {user.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
