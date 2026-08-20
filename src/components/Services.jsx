import { Link } from 'react-router-dom'
import { Star, ChevronRight } from 'lucide-react'

export default function Services() {
  const popularServices = [
    { 
      id: 'moto', 
      name: 'Dépannage Moto', 
      price: '2 000 FCFA', 
      rating: 4.8, 
      image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=400&q=80' 
    },
    { 
      id: 'auto', 
      name: 'Dépannage Auto', 
      price: '5 000 FCFA', 
      rating: 4.7, 
      image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=400&q=80' 
    },
    { 
      id: 'elec', 
      name: 'Électricien', 
      price: '3 000 FCFA', 
      rating: 4.8, 
      image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=400&q=80' 
    },
    { 
      id: 'plomberie', 
      name: 'Plombier', 
      price: '3 000 FCFA', 
      rating: 4.7, 
      image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=400&q=80' 
    },
    { 
      id: 'menage', 
      name: 'Ménage', 
      price: '2 500 FCFA', 
      rating: 4.6, 
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=400&q=80' 
    },
    { 
      id: 'coiffeur', 
      name: 'Coiffeur', 
      price: '2 000 FCFA', 
      rating: 4.7, 
      image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=400&q=80' 
    },
    { 
      id: 'couturier', 
      name: 'Couturier', 
      price: '2 500 FCFA', 
      rating: 4.7, 
      image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=400&q=80' 
    },
    { 
      id: 'lessive', 
      name: 'Lessive', 
      price: '1 500 FCFA', 
      rating: 4.5, 
      image: 'https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=400&q=80' 
    }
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
              Des tarifs transparents et fixés à l'avance sans mauvaise surprise
            </p>
          </div>

          <Link to="/services" className="text-xs sm:text-sm font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1">
            <span>Voir tous les services</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {popularServices.map((service) => (
            <Link 
              key={service.id}
              to={`/services?category=${service.id}`}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:border-orange-500 hover:shadow-md transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="h-24 w-full overflow-hidden relative bg-slate-100">
                  <img 
                    src={service.image} 
                    alt={service.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-1.5 right-1.5 bg-white/90 backdrop-blur-md px-1.5 py-0.5 rounded-md text-[10px] font-bold text-slate-800 flex items-center gap-0.5 shadow-2xs">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{service.rating}</span>
                  </div>
                </div>

                <div className="p-3 text-center">
                  <h3 className="font-bold text-slate-900 text-xs line-clamp-1 group-hover:text-orange-600 transition-colors">
                    {service.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    À partir de <span className="font-bold text-slate-900">{service.price}</span>
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  )
}
