import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/services/api'
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  ShieldCheck, 
  Lock, 
  Bell, 
  CreditCard, 
  Smartphone, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Save,
  Loader2
} from 'lucide-react'
import { beninData } from '@/data/benin'

export default function DashboardProfile() {
  const { user, updateUserState } = useAuth()
  const [activeTab, setActiveTab] = useState('personal')
  const [toastMessage, setToastMessage] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  // Profile Form States
  const [fullName, setFullName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [department, setDepartment] = useState(user?.department || '')
  const [commune, setCommune] = useState(user?.commune || '')
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)

  useEffect(() => {
    if (user) {
      setFullName(user.name || '')
      setEmail(user.email || '')
      setPhone(user.phone || '')
      setDepartment(user.department || '')
      setCommune(user.commune || '')
    }
  }, [user])

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'AK'
    const parts = name.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return 'AK'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  const [addresses, setAddresses] = useState([
    { id: 1, title: 'Domicile Principale', address: 'Porto-Novo, Bénin', isDefault: true }
  ])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setIsSaving(true)
    setErrorMessage(null)

    try {
      const res = await api.put('/auth/profile', {
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        department: department || null,
        commune: commune || null
      })

      if (res && res.user) {
        updateUserState(res.user)
      } else {
        // Fallback si pas de structure enveloppée
        updateUserState({
          ...user,
          name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          department: department || null,
          commune: commune || null
        })
      }

      setToastMessage('Modifications enregistrées avec succès !')
      setTimeout(() => setToastMessage(null), 3000)
    } catch (err) {
      const msg = err?.errors 
        ? Object.values(err.errors).flat().join(' ')
        : (err.message || 'Erreur lors de l\'enregistrement du profil.')
      setErrorMessage(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const getAvailableCommunes = () => {
    const selectedDept = beninData.departments.find(d => d.name === department)
    return selectedDept ? Array.from(new Set(selectedDept.communes)) : []
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Profile Header Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-700 text-white font-extrabold text-2xl flex items-center justify-center shadow-lg">
              {getInitials(fullName)}
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white text-xs">
              ✓
            </span>
          </div>
          <div>
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900">{fullName || 'Utilisateur GoRéparr'}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                Client Vérifié
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {email || 'Non renseigné'} {phone ? `• ${phone}` : ''}
              {(department || commune) ? ` • ${[commune, department].filter(Boolean).join(', ')}` : ''}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Compte Client GoRéparr</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="p-3 bg-orange-50 border border-orange-200 rounded-2xl text-center">
            <span className="text-xs font-bold text-orange-600 block">Compte Premium</span>
            <span className="text-[10px] text-slate-500">Garantie 100% active</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-1 overflow-x-auto">
        {[
          { id: 'personal', label: 'Informations personnelles', icon: User },
          { id: 'addresses', label: 'Adresses enregistrées', icon: MapPin },
          { id: 'payment', label: 'Moyens de paiement', icon: CreditCard },
          { id: 'security', label: 'Sécurité & Alerts', icon: Lock }
        ].map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB CONTENT: Personal Info */}
      {activeTab === 'personal' && (
        <form onSubmit={handleSaveProfile} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Informations du compte</h2>
            <p className="text-xs text-slate-500">Ces informations seront partagées avec l'artisan lors de chaque intervention.</p>
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs font-semibold text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Nom complet</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Adresse E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Téléphone mobile (SMS)</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Département (Bénin)</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <select
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.target.value)
                    setCommune('')
                  }}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 cursor-pointer"
                >
                  <option value="">Sélectionner un département</option>
                  {beninData.departments.map(dept => (
                    <option key={dept.name} value={dept.name}>{dept.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Commune / Ville</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <select
                  value={commune}
                  onChange={(e) => setCommune(e.target.value)}
                  disabled={!department}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 disabled:bg-slate-100 disabled:cursor-not-allowed cursor-pointer"
                >
                  <option value="">{department ? 'Sélectionner une commune' : 'Choisissez d\'abord un département'}</option>
                  {getAvailableCommunes().map(comm => (
                    <option key={comm} value={comm}>{comm}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end border-t border-slate-100">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs shadow transition-all flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-orange-400" />
                  <span>Enregistrer les modifications</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* TAB CONTENT: Addresses */}
      {activeTab === 'addresses' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-1">Carnet d'adresses</h2>
              <p className="text-xs text-slate-500">Gérez vos lieux habituels d'intervention</p>
            </div>
            <button className="px-4 py-2 rounded-xl bg-orange-500 text-white font-bold text-xs hover:bg-orange-600 flex items-center gap-1.5 shadow">
              <Plus className="w-4 h-4" />
              Ajouter une adresse
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map(addr => (
              <div key={addr.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 relative flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-sm text-slate-900">{addr.title}</span>
                    {addr.isDefault && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        Par défaut
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{addr.address}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <button className="text-slate-500 hover:text-slate-900 font-semibold">Éditer</button>
                  {!addr.isDefault && (
                    <button className="text-red-500 hover:text-red-700 font-semibold flex items-center gap-1">
                      <Trash2 className="w-3.5 h-3.5" /> Supprimer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: Payment Methods */}
      {activeTab === 'payment' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Modes de Paiement Enregistrés</h2>
            <p className="text-xs text-slate-500">Paiement sécurisé et chiffré par GoRéparr Pay</p>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">MTN Mobile Money</h4>
                  <p className="text-xs text-slate-500">+229 97 ** ** 56</p>
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">Connecté</span>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Visa **** 4892</h4>
                  <p className="text-xs text-slate-500">Expire 08/28</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-500">Actif</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Security */}
      {activeTab === 'security' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Sécurité & Notifications</h2>
            <p className="text-xs text-slate-500">Gérez votre mot de passe et vos préférences d'alerte</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-orange-500" />
                <div>
                  <p className="font-bold text-slate-900 text-sm">Notifications SMS & WhatsApp</p>
                  <p className="text-xs text-slate-500">Recevoir le suivi en temps réel de l'artisan</p>
                </div>
              </div>
              <input 
                type="checkbox" 
                checked={notificationsEnabled}
                onChange={() => setNotificationsEnabled(!notificationsEnabled)}
                className="w-5 h-5 text-orange-500 rounded focus:ring-orange-500 cursor-pointer"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 text-sm">Changer de mot de passe</p>
                <p className="text-xs text-slate-500">Dernière modification il y a 3 mois</p>
              </div>
              <button className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200">
                Modifier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
