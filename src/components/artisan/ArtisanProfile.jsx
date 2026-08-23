import { useState } from 'react'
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
  Save 
} from 'lucide-react'

export default function ArtisanProfile() {
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [formData, setFormData] = useState({
    name: 'Koffi Marius',
    phone: '+229 97 12 34 56',
    email: 'koffi.marius@artisan-goreparr.bj',
    specialties: 'Plomberie & Électricité Générales',
    zone: 'Porto-Novo (Djassin, Ouando, Tokpota, Avakpa, Oganla)',
    experience: '8 ans d\'expérience certifiée',
    cniNumber: '1098273645-BJ',
    ifuNumber: '3202114589201'
  })

  const handleSave = (e) => {
    e.preventDefault()
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 3000)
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

      {/* Main Profile Form */}
      <form onSubmit={handleSave} className="space-y-8">
        
        {/* Top Profile Hero Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white font-black text-2xl flex items-center justify-center shadow-xl">
              KM
            </div>
            <button type="button" className="absolute -bottom-1 -right-1 p-2 rounded-xl bg-slate-900 text-white shadow-md hover:bg-slate-800 transition-colors">
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1 text-center sm:text-left flex-1">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h2 className="text-xl font-black text-slate-900">{formData.name}</h2>
              <BadgeCheck className="w-5 h-5 text-emerald-500" />
            </div>
            <p className="text-xs font-bold text-orange-600">{formData.specialties}</p>
            <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" /> {formData.zone}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-1 shrink-0">
            <div className="flex items-center justify-center gap-1 text-amber-500 font-extrabold text-sm">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> 4.9 / 5.0
            </div>
            <p className="text-[11px] text-slate-400 font-semibold">98 dépannages réussis</p>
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
              <label className="text-xs font-bold text-slate-700 block mb-1">Numéro Téléphone Pro</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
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
              <label className="text-xs font-bold text-slate-700 block mb-1">Spécialité & Compétences</label>
              <input
                type="text"
                value={formData.specialties}
                onChange={(e) => setFormData({...formData, specialties: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>
        </div>

        {/* Official Identity Documents (CNI / IFU) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-6">
          <h3 className="text-base font-black text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" /> Documents de Vérification Legaux
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Carte Nationale d'Identité (CNI)</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800">Valide</span>
              </div>
              <p className="text-xs font-mono font-bold text-slate-600">N° : {formData.cniNumber}</p>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Numéro IFU Bénin</span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800">Vérifié</span>
              </div>
              <p className="text-xs font-mono font-bold text-slate-600">IFU : {formData.ifuNumber}</p>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-8 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Enregistrer les modifications</span>
          </button>
        </div>

      </form>

    </div>
  )
}
