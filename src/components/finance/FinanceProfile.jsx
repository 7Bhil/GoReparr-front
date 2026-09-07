import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { 
  Scale, 
  Mail, 
  Phone, 
  User, 
  Calendar, 
  Save, 
  CheckCircle2, 
  AlertCircle,
  Landmark
} from 'lucide-react'

export default function FinanceProfile() {
  const { user, updateBirthDate } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [birthDate, setBirthDate] = useState(user?.birth_date || '')
  const [statusMsg, setStatusMsg] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setEmail(user.email || '')
      setPhone(user.phone || '')
      setBirthDate(user.birth_date || '')
    }
  }, [user])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setStatusMsg(null)
    try {
      if (birthDate && birthDate !== user?.birth_date) {
        await updateBirthDate(birthDate)
      }
      setStatusMsg({ type: 'success', text: 'Profil financier mis à jour avec succès !' })
    } catch (err) {
      setStatusMsg({ type: 'error', text: err?.message || 'Erreur lors de la sauvegarde.' })
    } finally {
      setSaving(false)
      setTimeout(() => setStatusMsg(null), 4000)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 text-left font-sans">
      
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0E3864] to-slate-800 text-white shadow-lg flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center text-white text-xl font-black shadow-md shrink-0">
          DAF
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold font-heading">{user?.name || 'Direction Financière'}</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase border border-emerald-500/30">
              Accrédité
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Rôle : <strong>Directeur Administratif & Financier (DAF)</strong>
          </p>
        </div>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl flex items-center gap-2 text-xs font-semibold ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' 
            : 'bg-rose-50 border border-rose-200 text-rose-700'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Form Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-6 flex items-center gap-2 font-heading">
          <Scale className="w-5 h-5 text-emerald-600" />
          Informations du Compte Financier
        </h2>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Nom complet
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  disabled
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Adresse Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Numéro de téléphone / Identifiant
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={phone}
                  disabled
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Date de naissance
              </label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={birthDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 rounded-xl text-xs text-slate-800 font-medium outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Missions summary */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/60 space-y-2 mt-4">
            <p className="text-xs font-bold text-emerald-900">Prérogatives de la Direction Financière :</p>
            <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
              <li>Supervision de la comptabilité générale de l'entreprise (SYSCOHADA Révisé)</li>
              <li>Conformité fiscale république du Bénin (TVA 18%, e-MECeF, AIB, Impôt Sociétés)</li>
              <li>Gestion de la trésorerie globale (Comptes Bancaires & Portefeuilles Mobile Money)</li>
              <li>Validation et contrôle des virements artisans</li>
            </ul>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
            </button>
          </div>
        </form>
      </div>

    </div>
  )
}
