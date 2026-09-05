import { Link } from 'react-router-dom'
import { 
  ChevronRight, 
  Wrench, 
  Scissors, 
  Sparkles, 
  Car, 
  Tv, 
  ShoppingBag, 
  BadgeCheck 
} from 'lucide-react'
import OptimizedImage from '@/components/ui/OptimizedImage'

export default function Services() {
  const officialDomains = [
    { 
      id: 'batiment', 
      name: 'Bâtiment, Dépannage & Maintenance', 
      subtitle: 'Électricité, plomberie, maçonnerie, peinture, clim...', 
      price: 'À partir de 3 000 FCFA', 
      icon: Wrench,
      image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80' 
    },
    { 
      id: 'beaute', 
      name: 'Mode, Beauté & Bien-être', 
      subtitle: 'Coiffure, esthétique, couture, stylisme, cordonnerie...', 
      price: 'À partir de 2 000 FCFA', 
      icon: Scissors,
      image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80' 
    },
    { 
      id: 'entretien', 
      name: 'Entretien, Nettoyage & Confort', 
      subtitle: 'Ménage, blanchisserie, jardinage, lavage auto/moto...', 
      price: 'À partir de 2 500 FCFA', 
      icon: Sparkles,
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80' 
    },
    { 
      id: 'mecanique', 
      name: 'Mécanique & Mobilité', 
      subtitle: 'Mécanique auto/moto, vulcanisation, assistance route...', 
      price: 'À partir de 2 000 FCFA', 
      icon: Car,
      image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80' 
    },
    { 
      id: 'electronique', 
      name: 'Services Électroniques & Numériques', 
      subtitle: 'Réparation électronique, installation d’équipements...', 
      price: 'À partir de 4 000 FCFA', 
      icon: Tv,
      image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80' 
    },
    { 
      id: 'courses', 
      name: 'Courses & Autres Services', 
      subtitle: 'Achat de médicaments, livraison de gaz, courses...', 
      price: 'À partir de 1 500 FCFA', 
      icon: ShoppingBag,
      image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=600&q=80' 
    }
  ]

  return (
    <section className="py-10 sm:py-12 bg-white border-b border-slate-200/80 text-left">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-orange-600">Offre Globale GoRéparr</span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
              Les 6 grands domaines d'intervention
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Des artisans qualifiés et certifiés pour répondre à tous vos besoins quotidiens à domicile
            </p>
          </div>

          <Link to="/services" className="text-xs sm:text-sm font-extrabold text-orange-600 hover:text-orange-700 flex items-center gap-1 shrink-0">
            <span>Explorer tous les domaines</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {officialDomains.map((domain) => {
            const Icon = domain.icon
            return (
              <Link 
                key={domain.id}
                to={`/services?category=${domain.id}`}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden hover:border-orange-500 hover:shadow-xl transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="h-44 w-full overflow-hidden relative bg-slate-100">
                    <OptimizedImage 
                      src={domain.image} 
                      alt={domain.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      fallbackTitle="Bienvenue sur GoRéparr"
                      fallbackSubtitle={domain.name}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none"></div>
                    
                    <div className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur-md px-2.5 py-1 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-md">
                      <Icon className="w-4 h-4 text-orange-400" />
                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
                    </div>

                    <div className="absolute bottom-3 left-4 right-4">
                      <span className="text-[10px] font-bold text-orange-300 uppercase tracking-wider block">Catégorie Partenaire</span>
                      <h3 className="font-extrabold text-white text-base line-clamp-1 group-hover:text-orange-400 transition-colors">
                        {domain.name}
                      </h3>
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      {domain.subtitle}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-slate-100 mt-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">{domain.price}</span>
                  <span className="text-xs font-bold text-orange-600 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    Commander <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>

      </div>
    </section>
  )
}
