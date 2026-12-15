import { useState, useEffect } from 'react'
import { 
  UserCheck, 
  ShieldCheck, 
  BadgeCheck, 
  MapPin, 
  Wrench, 
  Phone, 
  Mail, 
  FileText, 
  CheckCircle2, 
  Star, 
  Camera, 
  Save,
  Loader2
} from 'lucide-react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

export default function ArtisanProfile() {
  const { user } = useAuth()
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [availableTrades, setAvailableTrades] = useState([])

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    workshop_name: '',
    trade: '',
    whatsapp_number: '',
    city: '',
    neighborhood: '',
    npi_number: '',
    ifu_number: '',
    rating: 5.0,
    completed_jobs_count: 0
  })

  useEffect(() => {
    let isMounted = true
    api.get('/trades')
      .then(res => {
        if (res?.data && Array.isArray(res.data)) {
          setAvailableTrades(res.data.map(t => t.name))
        }
      })
      .catch(() => {})

    api.get('/artisan/profile')
      .then((res) => {
        if (!isMounted) return
        if (res && res.artisan) {
          const a = res.artisan
          setFormData({
            name: a.user?.name || user?.name || '',
            phone: a.user?.phone || user?.phone || '',
            email: a.user?.email || user?.email || '',
            workshop_name: a.workshop_name || 'Atelier Artisan',
            trade: a.trade || a.domain || 'Dépannage & Maintenance',
            whatsapp_number: a.whatsapp_number || a.user?.phone || '',
            city: a.city || 'Porto-Novo',
            neighborhood: a.neighborhood || '',
            npi_number: a.npi_number || '',
            ifu_number: a.ifu_number || '',
            rating: a.rating || 5.0,
            completed_jobs_count: a.completed_jobs_count || 0
          })
        }
      })
      .catch((err) => console.warn('Profile fetch warning:', err))
      .finally(() => { if (isMounted) setLoading(false) })

    return () => { isMounted = false }
  }, [user])

  const handleSave = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setSaveError('')
    try {
      await api.put('/artisan/profile', {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        workshop_name: formData.workshop_name,
        trade: formData.trade,
        whatsapp_number: formData.whatsapp_number,
        city: formData.city,
        neighborhood: formData.neighborhood,
        npi_number: formData.npi_number,
        ifu_number: formData.ifu_number
      })
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 3000)
    } catch (err) {
      setSaveError(err.message || 'Erreur lors de la sauvegarde du profil.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8 text-left max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-orange-500" /> Mon Profil Professionnel
          </h1>
          <p className="text-sm text-slate-600 font-medium">
            Gérez vos informations d'artisan partenaire, pièces CNI/IFU et zone d'intervention.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold flex items-center gap-1.5">
            <BadgeCheck className="w-4 h-4 text-emerald-600" /> Profil Certifié GoRéparr
          </span>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Modifications enregistrées avec succès !
        </div>
      )}

      {saveError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
          {saveError}
        </div>
      )}

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-8">
        
        {/* Top Profile Hero Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white font-black text-2xl flex items-center justify-center shadow-xl">
              {(formData.name || 'AP').substring(0, 2).toUpperCase()}
            </div>
          </div>

          <div className="space-y-1 text-center sm:text-left flex-1">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-black text-slate-900">{formData.name || 'Artisan GoRéparr'}</h2>
              <BadgeCheck className="w-5 h-5 text-emerald-500" />
            </div>
            <p className="text-xs font-bold text-orange-600">{formData.workshop_name || formData.trade}</p>
            <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" /> {formData.city} ({formData.neighborhood})
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-1 shrink-0">
            <div className="flex items-center justify-center gap-1 text-amber-500 font-extrabold text-sm">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {formData.rating || 5.0} / 5.0
            </div>
            <p className="text-[11px] text-slate-400 font-semibold">{formData.completed_jobs_count || 0} dépannage(s) réalisé(s)</p>
          </div>
        </div>

        {/* Informatique & Identity Section */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6">
          <h3 className="text-base font-black text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-500" /> Informations Personnelles & Contact
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Nom complet</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Nom de l'atelier / Entreprise</label>
              <input
                type="text"
                value={formData.workshop_name}
                onChange={(e) => setFormData({...formData, workshop_name: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Numéro Téléphone Pro</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Numéro WhatsApp Pro</label>
              <input
                type="text"
                value={formData.whatsapp_number}
                onChange={(e) => setFormData({...formData, whatsapp_number: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Adresse Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Métier / Domaine d'activité</label>
              {availableTrades.length > 0 ? (
                <select
                  value={formData.trade}
                  onChange={(e) => setFormData({...formData, trade: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                >
                  {/* Inclure la valeur actuelle si elle ne fait pas partie des options officielles */}
                  {formData.trade && !availableTrades.includes(formData.trade) && (
                    <option value={formData.trade}>{formData.trade}</option>
                  )}
                  {availableTrades.map((tradeName) => (
                    <option key={tradeName} value={tradeName}>{tradeName}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={formData.trade}
                  onChange={(e) => setFormData({...formData, trade: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Ville</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({...formData, city: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Quartier / Zone d'intervention</label>
              <input
                type="text"
                value={formData.neighborhood}
                onChange={(e) => setFormData({...formData, neighborhood: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>
        </div>

        {/* Official Identity Documents (CNI / IFU) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6">
          <h3 className="text-base font-black text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" /> Documents de Vérification Légaux
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Carte Nationale d'Identité (CNI)</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800">Certifié Admin</span>
              </div>
              <p className="text-xs font-mono font-bold text-slate-600">Dossier Validé</p>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Numéro NPI (Bénin)</label>
              <input
                type="text"
                placeholder="Ex: 10 chiffres NPI"
                value={formData.npi_number}
                onChange={(e) => setFormData({...formData, npi_number: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Numéro IFU (Optionnel)</label>
              <input
                type="text"
                placeholder="13 chiffres IFU DGI"
                value={formData.ifu_number}
                onChange={(e) => setFormData({...formData, ifu_number: e.target.value})}
                placeholder="Ex: 3202114589201"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{submitting ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
          </button>
        </div>

      </form>

    </div>
  )
}
