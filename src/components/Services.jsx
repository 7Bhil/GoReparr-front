import { Link } from 'react-router-dom'
import { Star, ChevronRight, Bike, Car, Zap, Droplet, Sparkles, Scissors, Shirt, WashingMachine } from 'lucide-react'

export default function Services() {
  const popularServices = [
    { id: 'moto', name: 'Dépannage Moto', price: '2 000 FCFA', rating: 4.8, icon: Bike, color: 'text-blue-600 bg-blue-50 border-blue-100' },
    { id: 'auto', name: 'Dépannage Auto', price: '5 000 FCFA', rating: 4.7, icon: Car, color: 'text-orange-600 bg-orange-50 border-orange-100' },
    { id: 'elec', name: 'Électricien', price: '3 000 FCFA', rating: 4.8, icon: Zap, color: 'text-amber-600 bg-amber-50 border-amber-100' },
    { id: 'plomberie', name: 'Plombier', price: '3 000 FCFA', rating: 4.7, icon: Droplet, color: 'text-cyan-600 bg-cyan-50 border-cyan-100' },
    { id: 'menage', name: 'Ménage', price: '2 500 FCFA', rating: 4.6, icon: Sparkles, color: 'text-purple-600 bg-purple-50 border-purple-100' },
    { id: 'coiffeur', name: 'Coiffeur', price: '2 000 FCFA', rating: 4.7, icon: Scissors, color: 'text-pink-600 bg-pink-50 border-pink-100' },
    { id: 'couturier', name: 'Couturier', price: '2 500 FCFA', rating: 4.7, icon: Shirt, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
    { id: 'lessive', name: 'Lessive', price: '1 500 FCFA', rating: 4.5, icon: WashingMachine, color: 'text-teal-600 bg-teal-50 border-teal-100' }
  ]

  return (
    <section className="py-16 bg-white border-b border-slate-200/80 text-left">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Nos services populaires
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Des tarifs transparents et connus à l'avance
            </p>
          </div>

          <Link to="/services" className="text-xs sm:text-sm font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1">
            <span>Voir tous les services</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {popularServices.map((service) => {
            const Icon = service.icon
            return (
              <Link 
                key={service.id}
                to={`/services?category=${service.id}`}
                className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-orange-500 hover:shadow-lg transition-all group flex flex-col items-center text-center"
              >
                <div className={`w-12 h-12 rounded-2xl ${service.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-900 text-xs line-clamp-1 group-hover:text-orange-600 transition-colors">
                  {service.name}
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  À partir de <span className="font-semibold text-slate-800">{service.price}</span>
                </p>
                <div className="flex items-center gap-1 mt-2 text-[11px] font-bold text-slate-700 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200/60">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{service.rating}</span>
                </div>
              </Link>
            )
          })}
        </div>

      </div>
    </section>
  )
}
