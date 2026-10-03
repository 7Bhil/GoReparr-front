import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { 
  Search, 
  BadgeCheck, 
  ChevronRight,
  ArrowUpDown,
  Wrench,
  Scissors,
  Brush,
  Car,
  Tv,
  ShoppingBag
} from 'lucide-react'
import OptimizedImage from '@/components/ui/OptimizedImage'

export default function ServicesPage() {
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || 'Tous'
  const initialSearch = searchParams.get('search') || ''

  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [searchQuery, setSearchQuery] = useState(initialSearch)

  useEffect(() => {
    const categoryName = officialCategories.find(c => c.id === selectedCategory)?.name
    if (selectedCategory && selectedCategory !== 'Tous') {
      document.title = `${categoryName || selectedCategory} | GoRéparr Bénin`
    } else {
      document.title = 'Tous les Services & Artisans au Bénin | GoRéparr'
    }
  }, [selectedCategory])

  const officialCategories = [
    { id: 'Tous', name: 'Tous les domaines' },
    { id: 'batiment', name: 'Bâtiment, Dépannage & Maintenance' },
    { id: 'beaute', name: 'Mode, Beauté & Bien-être' },
    { id: 'entretien', name: 'Entretien, Nettoyage & Confort' },
    { id: 'mecanique', name: 'Mécanique & Mobilité' },
    { id: 'electronique', name: 'Services Électroniques & Numériques' },
    { id: 'courses', name: 'Courses & Autres Services' }
  ]

  const servicesList = [
    {
      id: 1,
      title: 'Plomberie & Recherche de fuites',
      categoryId: 'batiment',
      categoryName: 'Bâtiment, Dépannage & Maintenance',
      price: '3 000 FCFA',
      reviews: 230,
      image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=600&q=80',
      description: 'Débouchage canalisation, réparation de fuite d\'eau sous évier et sanitaires.'
    },
    {
      id: 2,
      title: 'Électricité Générale & Dépannage',
      categoryId: 'batiment',
      categoryName: 'Bâtiment, Dépannage & Maintenance',
      price: '3 000 FCFA',
      reviews: 210,
      image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=600&q=80',
      description: 'Recherche de court-circuit, installation disjoncteur et prises de courant.'
    },
    {
      id: 3,
      title: 'Climatisation & Froid',
      categoryId: 'batiment',
      categoryName: 'Bâtiment, Dépannage & Maintenance',
      price: '5 000 FCFA',
      reviews: 130,
      image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=600&q=80',
      description: 'Recharge gaz R410A, entretien filtres et dépannage climatiseur.'
    },
    {
      id: 4,
      title: 'Coiffure & Esthétique à Domicile',
      categoryId: 'beaute',
      categoryName: 'Mode, Beauté & Bien-être',
      price: '2 000 FCFA',
      reviews: 150,
      image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80',
      description: 'Coupe homme/femme, dégradé, tresses et soins esthétiques à domicile.'
    },
    {
      id: 5,
      title: 'Couture, Stylisme & Cordonnerie',
      categoryId: 'beaute',
      categoryName: 'Mode, Beauté & Bien-être',
      price: '2 500 FCFA',
      reviews: 90,
      image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80',
      description: 'Ajustement vêtements sur mesure, fermetures éclair et réparation chaussures.'
    },
    {
      id: 6,
      title: 'Ménage & Blanchisserie à Domicile',
      categoryId: 'entretien',
      categoryName: 'Entretien, Nettoyage & Confort',
      price: '2 500 FCFA',
      reviews: 120,
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80',
      description: 'Nettoyage complet villa/appartement, repassage et blanchisserie.'
    },
    {
      id: 7,
      title: 'Lavage & Entretien Auto / Moto',
      categoryId: 'entretien',
      categoryName: 'Entretien, Nettoyage & Confort',
      price: '2 000 FCFA',
      reviews: 140,
      image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=600&q=80',
      description: 'Lavage écologique à domicile avec nettoyage des sièges et jantes.'
    },
    {
      id: 8,
      title: 'Dépannage Mécanique Moto & Vulcanisation',
      categoryId: 'mecanique',
      categoryName: 'Mécanique & Mobilité',
      price: '2 000 FCFA',
      reviews: 230,
      image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80',
      description: 'Assistance panne sèche, pneu crevé, bougie & mécanique moto en urgence.'
    },
    {
      id: 9,
      title: 'Mécanique Automobile & Remorquage',
      categoryId: 'mecanique',
      categoryName: 'Mécanique & Mobilité',
      price: '5 000 FCFA',
      reviews: 180,
      image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=600&q=80',
      description: 'Batterie à plat, démarrage aux câbles, diagnostic moteur et remorquage.'
    },
    {
      id: 10,
      title: 'Réparation Électronique & PC/TV',
      categoryId: 'electronique',
      categoryName: 'Services Électroniques & Numériques',
      price: '4 000 FCFA',
      reviews: 95,
      image: 'https://plus.unsplash.com/premium_photo-1664301887532-328f07bb2c24?auto=format&fit=crop&w=600&q=80',
      description: 'Réparation téléviseurs, ordinateurs, installation décodeurs et caméras.'
    },
    {
      id: 11,
      title: 'Achat Médicaments & Delivery Gaz',
      categoryId: 'courses',
      categoryName: 'Courses & Autres Services',
      price: '1 500 FCFA',
      reviews: 115,
      image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=600&q=80',
      description: 'Livraison express de bouteilles de gaz, pharmacie de garde et courses urgentes.'
    }
  ]

  const filteredServices = servicesList.filter(service => {
    const matchesCategory = selectedCategory === 'Tous' || service.categoryId === selectedCategory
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
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Catalogue des Services GoRéparr</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">Sélectionnez parmi nos 6 grands domaines d'intervention à domicile</p>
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
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Category Sidebar */}
          <div className="lg:col-span-4">
            <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-1.5 sticky top-24">
              <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Grands Domaines (6)</p>
              {officialCategories.map((cat) => {
                const active = selectedCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center justify-between ${
                      active 
                        ? 'bg-slate-900 text-white shadow-md'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="line-clamp-1">{cat.name}</span>
                    {active && <ChevronRight className="w-4 h-4 text-orange-400 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Services Grid */}
          <div className="lg:col-span-8">
            {filteredServices.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
                <p className="font-bold text-slate-800 text-sm">Aucun service ne correspond à vos critères.</p>
                <button 
                  onClick={() => { setSelectedCategory('Tous'); setSearchQuery(''); }}
                  className="mt-3 text-xs font-bold text-orange-600 hover:underline"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {filteredServices.map((service) => (
                  <div 
                    key={service.id}
                    className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Photo with instant fallback */}
                      <div className="h-44 w-full relative overflow-hidden bg-slate-100">
                        <OptimizedImage 
                          src={service.image} 
                          alt={service.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          fallbackTitle="Bienvenue sur GoRéparr"
                          fallbackSubtitle={service.title}
                        />
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md text-[10px] font-bold text-white flex items-center gap-1 z-20">
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="truncate max-w-[120px]">{service.categoryName}</span>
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
                        <span className="text-sm font-black text-slate-900">{service.price}</span>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Certifié</span>
                      </div>
                    </div>

                    {/* CTA Button */}
                    <div className="px-5 pb-5">
                      <Link to={`/dashboard/order?service=${encodeURIComponent(service.title)}`}>
                        <button className="w-full py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition-colors flex items-center justify-center gap-1.5">
                          <span>Commander ce dépannage</span>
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
