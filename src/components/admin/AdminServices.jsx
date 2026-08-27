import { useState } from 'react'
import { 
  Layers, 
  Wrench, 
  Scissors, 
  Sparkles, 
  Car, 
  Tv, 
  ShoppingBag, 
  Edit3, 
  CheckCircle2, 
  Plus,
  Trash2,
  X
} from 'lucide-react'

export default function AdminServices() {
  const [officialDomains, setOfficialDomains] = useState([
    {
      id: 'batiment',
      name: 'Bâtiment, Dépannage & Maintenance',
      subtitle: 'Urgences & rénovations',
      services: ['Électricité', 'Plomberie', 'Maçonnerie', 'Peinture', 'Menuiserie', 'Froid & Clim', 'Serrurerie'],
      basePrice: '3 000 FCFA',
      icon: Wrench,
      active: true
    },
    {
      id: 'beaute',
      name: 'Mode, Beauté & Bien-être',
      subtitle: 'À domicile',
      services: ['Coiffure', 'Esthétique', 'Couture', 'Stylisme', 'Cordonnerie'],
      basePrice: '2 000 FCFA',
      icon: Scissors,
      active: true
    },
    {
      id: 'entretien',
      name: 'Entretien, Nettoyage & Confort',
      subtitle: 'Propreté & jardin',
      services: ['Ménage', 'Blanchisserie', 'Jardinage', 'Lavage auto/moto'],
      basePrice: '2 500 FCFA',
      icon: Sparkles,
      active: true
    },
    {
      id: 'mecanique',
      name: 'Mécanique & Mobilité',
      subtitle: 'Assistance route',
      services: ['Mécanique auto/moto', 'Vulcanisation', 'Remorquage'],
      basePrice: '2 000 FCFA',
      icon: Car,
      active: true
    },
    {
      id: 'electronique',
      name: 'Services Électroniques & Numériques',
      subtitle: 'High-tech & réseaux',
      services: ['Réparation électronique', 'Installation d’équipements', 'Dépannage PC/TV'],
      basePrice: '4 000 FCFA',
      icon: Tv,
      active: true
    },
    {
      id: 'courses',
      name: 'Courses & Autres Services',
      subtitle: 'Conciergerie locale',
      services: ['Achat de médicaments', 'Livraison de gaz', 'Courses express'],
      basePrice: '1 500 FCFA',
      icon: ShoppingBag,
      active: true
    }
  ])

  // Edit Modal State
  const [editingDomain, setEditingDomain] = useState(null)
  const [editName, setEditName] = useState('')
  const [editSubtitle, setEditSubtitle] = useState('')
  const [editBasePrice, setEditBasePrice] = useState('')
  const [editServicesList, setEditServicesList] = useState([])
  const [newSubServiceText, setNewSubServiceText] = useState('')

  const [toastMessage, setToastMessage] = useState(null)

  const toggleDomainActive = (id) => {
    setOfficialDomains(officialDomains.map(d => d.id === id ? { ...d, active: !d.active } : d))
  }

  const handleOpenEditModal = (domain) => {
    setEditingDomain(domain)
    setEditName(domain.name)
    setEditSubtitle(domain.subtitle)
    setEditBasePrice(domain.basePrice)
    setEditServicesList([...domain.services])
    setNewSubServiceText('')
  }

  const handleAddSubService = () => {
    if (!newSubServiceText.trim()) return
    if (!editServicesList.includes(newSubServiceText.trim())) {
      setEditServicesList([...editServicesList, newSubServiceText.trim()])
    }
    setNewSubServiceText('')
  }

  const handleRemoveSubService = (serviceToRemove) => {
    setEditServicesList(editServicesList.filter(s => s !== serviceToRemove))
  }

  const handleSaveDomainChanges = (e) => {
    e.preventDefault()
    if (!editingDomain) return

    setOfficialDomains(officialDomains.map(d => {
      if (d.id === editingDomain.id) {
        return {
          ...d,
          name: editName,
          subtitle: editSubtitle,
          basePrice: editBasePrice,
          services: editServicesList
        }
      }
      return d
    }))

    setEditingDomain(null)
    setToastMessage(`Domaine "${editName}" mis à jour avec succès !`)
    setTimeout(() => setToastMessage(null), 4000)
  }

  return (
    <div className="space-y-6 text-left">
      {/* Notification Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Configuration des 6 Grands Domaines</h1>
          <p className="text-xs text-slate-500 mt-1">Ajustez la tarification de référence, les prestations et l'activation sur la plateforme.</p>
        </div>
      </div>

      {/* Domain Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {officialDomains.map((domain) => {
          const Icon = domain.icon
          return (
            <div 
              key={domain.id}
              className={`p-6 rounded-3xl border transition-all flex flex-col justify-between ${
                domain.active 
                  ? 'bg-white border-slate-200 shadow-xs hover:border-orange-500' 
                  : 'bg-slate-100 border-slate-300 opacity-60'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-extrabold shadow-sm">
                    <Icon className="w-6 h-6 text-orange-500" />
                  </div>
                  <button
                    onClick={() => toggleDomainActive(domain.id)}
                    className={`px-3 py-1 rounded-full text-[10px] font-extrabold border transition-all ${
                      domain.active 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-slate-200 text-slate-600 border-slate-300'
                    }`}
                  >
                    {domain.active ? 'Actif sur la plateforme' : 'Désactivé'}
                  </button>
                </div>

                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">{domain.name}</h3>
                  <p className="text-xs text-orange-600 font-semibold mt-0.5">{domain.subtitle}</p>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Services inclus ({domain.services.length}) :</p>
                  <div className="flex flex-wrap gap-1.5">
                    {domain.services.map(s => (
                      <span key={s} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200/70">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">Tarif plancher</span>
                  <span className="text-sm font-black text-slate-900">{domain.basePrice}</span>
                </div>
                <button 
                  onClick={() => handleOpenEditModal(domain)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                >
                  <Edit3 className="w-3.5 h-3.5 text-orange-400" />
                  Éditer
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Edit Domain Modal */}
      {editingDomain && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 text-left space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-orange-500 uppercase tracking-wider">Édition Administrateur</span>
                <h3 className="text-lg font-black text-slate-900">{editingDomain.name}</h3>
              </div>
              <button 
                onClick={() => setEditingDomain(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDomainChanges} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Nom du Domaine
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Sous-titre / Description Courte
                </label>
                <input
                  type="text"
                  value={editSubtitle}
                  onChange={(e) => setEditSubtitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Tarif Plancher Indicatif (FCFA)
                </label>
                <input
                  type="text"
                  value={editBasePrice}
                  onChange={(e) => setEditBasePrice(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              {/* Sub-services Manager */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Sous-prestations incluses ({editServicesList.length})
                </label>
                
                <div className="flex items-center gap-2 mb-3">
                  <input
                    type="text"
                    value={newSubServiceText}
                    onChange={(e) => setNewSubServiceText(e.target.value)}
                    placeholder="Ex: Nettoyage Vitres, Diagnostic..."
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubService}
                    className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-1 shrink-0 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200/80 max-h-48 overflow-y-auto">
                  {editServicesList.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">Aucune sous-prestation. Ajoute en une ci-dessus.</span>
                  ) : (
                    editServicesList.map((service) => (
                      <span key={service} className="px-3 py-1 rounded-xl bg-white text-slate-800 text-xs font-bold border border-slate-200 flex items-center gap-2 shadow-2xs">
                        <span>{service}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSubService(service)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingDomain(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Enregistrer les modifications</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
