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
  Plus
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

  const toggleDomainActive = (id) => {
    setOfficialDomains(officialDomains.map(d => d.id === id ? { ...d, active: !d.active } : d))
  }

  return (
    <div className="space-y-6 text-left">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Configuration des 6 Grands Domaines</h1>
          <p className="text-xs text-slate-500 mt-1">Ajustez la tarification de référence, les prestations et l'activation sur l'application.</p>
        </div>

        <button 
          onClick={() => alert("Formulaire de création d'une sous-prestation...")}
          className="px-4 py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter une sous-prestation</span>
        </button>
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
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Services inclus :</p>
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
                  onClick={() => alert(`Édition du domaine ${domain.name}`)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Éditer</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>

    </div>
  )
}
