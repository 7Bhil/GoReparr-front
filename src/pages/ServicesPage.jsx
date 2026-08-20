import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { 
  Search, 
  Star, 
  ChevronRight,
  ArrowUpDown
} from 'lucide-react'

export default function ServicesPage() {
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || 'Tous'
  const initialSearch = searchParams.get('search') || ''

  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [searchQuery, setSearchQuery] = useState(initialSearch)

  const categories = [
    'Tous',
    'Dépannage',
    'Maison',
    'Électricité',
    'Plomberie',
    'Nettoyage',
    'Beauté',
    'Mode',
    'Autres'
  ]

  const servicesList = [
    {
      id: 1,
      title: 'Dépannage Moto',
      category: 'Dépannage',
      price: '2 000 FCFA',
      rating: 4.8,
      reviews: 230,
      image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80',
      description: 'Réparation panne sèche, pneu crevé, bougie & diagnostic moto.'
    },
    {
      id: 2,
      title: 'Dépannage Auto',
      category: 'Dépannage',
      price: '5 000 FCFA',
      rating: 4.7,
      reviews: 180,
      image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=600&q=80',
      description: 'Remorquage, batterie à plat, démarrage câbles et diagnostic moteur.'
    },
    {
      id: 3,
      title: 'Électricien',
      category: 'Électricité',
      price: '3 000 FCFA',
      rating: 4.8,
      reviews: 210,
      image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80',
      description: 'Recherche de court-circuit, remplacement prises et disjoncteur.'
    },
    {
      id: 4,
      title: 'Plombier',
      category: 'Plomberie',
      price: '3 000 FCFA',
      rating: 4.7,
      reviews: 160,
      image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=600&q=80',
      description: 'Débouchage, fuites d\'eau sous évier et sanitaires.'
    },
    {
      id: 5,
      title: 'Ménage & Nettoyage',
      category: 'Nettoyage',
      price: '2 500 FCFA',
      rating: 4.6,
      reviews: 120,
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80',
      description: 'Nettoyage à domicile, repassage et grand ménage de printemps.'
    },
    {
      id: 6,
      title: 'Coiffeur à domicile',
      category: 'Beauté',
      price: '2 000 FCFA',
      rating: 4.6,
      reviews: 150,
      image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80',
      description: 'Coupe homme, dégradé, barbe et coiffure femme à domicile.'
    },
    {
      id: 7,
      title: 'Couturier & Retouches',
      category: 'Mode',
      price: '2 500 FCFA',
      rating: 4.7,
      reviews: 90,
      image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80',
      description: 'Ajustement vêtements, fermeture éclair et confection sur mesure.'
    },
    {
      id: 8,
      title: 'Lessive & Pressing',
      category: 'Maison',
      price: '1 500 FCFA',
      rating: 4.7,
      reviews: 110,
      image: 'https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=600&q=80',
      description: 'Lavage, séchage et pliage de linge avec collecte à domicile.'
    },
    {
      id: 9,
      title: 'Climatisation & Froid',
      category: 'Maison',
      price: '5 000 FCFA',
      rating: 4.7,
      reviews: 130,
      image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=600&q=80',
      description: 'Recharge gaz R410A, nettoyage filtres et entretien climatiseur.'
    }
  ]

  const filteredServices = servicesList.filter(service => {
    const matchesCategory = selectedCategory === 'Tous' || service.category.toLowerCase() === selectedCategory.toLowerCase()
    const matchesSearch = service.title.toLowerCase().includes(searchQuery.toLowerCase()) || service.description.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 text-left">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Title Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Tous les services</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">Des artisans qualifiés prêts à intervenir près de chez vous</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un service..."
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            {/* Sort */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <span>Trier</span>
            </div>
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Category Sidebar */}
          <div className="lg:col-span-3">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1 sticky top-24">
              <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Catégories</p>
              {categories.map((cat) => {
                const active = selectedCategory.toLowerCase() === cat.toLowerCase()
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-between ${
                      active 
                        ? 'bg-slate-900 text-white font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cat}</span>
                    {active && <ChevronRight className="w-3.5 h-3.5 text-orange-400" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Services Grid */}
          <div className="lg:col-span-9">
            {filteredServices.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <p className="font-bold text-slate-800 text-sm">Aucun service ne correspond à vos critères.</p>
                <button 
                  onClick={() => { setSelectedCategory('Tous'); setSearchQuery(''); }}
                  className="mt-3 text-xs font-bold text-orange-600 hover:underline"
                >
                  Réinitialiser la recherche
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredServices.map((service) => (
                  <div 
                    key={service.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Photo */}
                      <div className="h-44 w-full relative overflow-hidden bg-slate-100">
                        <img 
                          src={service.image} 
                          alt={service.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-slate-900/80 backdrop-blur-md text-[10px] font-bold text-white">
                          {service.category}
                        </span>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 space-y-2">
                        <h3 className="font-bold text-slate-900 text-base group-hover:text-orange-600 transition-colors">
                          {service.title}
                        </h3>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {service.description}
                        </p>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="p-5 pt-0 border-t border-slate-100 mt-2 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block font-medium">À partir de</span>
                        <span className="text-sm font-extrabold text-slate-900">{service.price}</span>
                      </div>

                      <div className="flex items-center gap-1 text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{service.rating}</span>
                        <span className="text-slate-400 text-[10px]">({service.reviews})</span>
                      </div>
                    </div>

                    {/* CTA Button */}
                    <div className="px-5 pb-5">
                      <Link to={`/artisan/1?service=${encodeURIComponent(service.title)}`}>
                        <button className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-orange-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5">
                          <span>Voir les artisans</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
