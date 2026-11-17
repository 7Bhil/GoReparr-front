import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/ui/SEOHead'
import { 
  Search, 
  BadgeCheck, 
  ChevronRight,
  Clock,
  Wrench,
  Scissors,
  Brush,
  Car,
  Tv,
  ShoppingBag,
  Sparkles,
  X
} from 'lucide-react'
import { 
  DOMAINS_CONFIG, 
  SERVICES_CATALOG, 
  getCategoriesByDomain, 
  findDomainById 
} from '@/data/servicesCatalog'
import { api } from '@/services/api'

export default function ServicesPage() {
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || 'Tous'
  const initialSearch = searchParams.get('search') || ''

  const [servicesList, setServicesList] = useState(SERVICES_CATALOG)
  const [selectedDomain, setSelectedDomain] = useState(initialCategory)
  const [selectedSubCategory, setSelectedSubCategory] = useState('Toutes')
  const [searchQuery, setSearchQuery] = useState(initialSearch)

  useEffect(() => {
    let isMounted = true
    api.get('/services')
      .then(res => {
        if (!isMounted) return
        const list = res?.data || (Array.isArray(res) ? res : [])
        if (list && list.length > 0) {
          const mapped = list.map(s => {
            const isQuote = Boolean(s.is_quote_required)
            const numeric = isQuote ? 0 : Math.round(parseFloat(s.base_price) || 0)
            return {
              ...s,
              numericPrice: numeric,
              formattedPrice: isQuote ? 'Sur devis' : (s.formatted_price || (numeric.toLocaleString('fr-FR') + ' FCFA'))
            }
          })
          setServicesList(mapped)
        }
      })
      .catch(() => {})

    return () => { isMounted = false }
  }, [])

  const domainIconMap = {
    batiment: Wrench,
    beaute: Scissors,
    entretien: Brush,
    mecanique: Car,
    electronique: Tv,
    courses: ShoppingBag,
  }

  useEffect(() => {
    if (selectedDomain && selectedDomain !== 'Tous') {
      const dom = findDomainById(selectedDomain)
      document.title = `${dom.name} | GoRéparr Bénin`
    } else {
      document.title = 'Catalogue des Prestations & Tarifs Officiels | GoRéparr Bénin'
    }
  }, [selectedDomain])

  const officialCategories = [
    { id: 'Tous', name: 'Tous les domaines' },
    ...DOMAINS_CONFIG
  ]

  // Sous-catégories pour le domaine sélectionné
  const availableSubCategories = selectedDomain !== 'Tous' 
    ? ['Toutes', ...getCategoriesByDomain(selectedDomain)]
    : []

  const filteredServices = servicesList.filter(service => {
    const matchesDomain = selectedDomain === 'Tous' || service.domain === selectedDomain
    const matchesSubCat = selectedDomain === 'Tous' || selectedSubCategory === 'Toutes' || service.category === selectedSubCategory
    const q = searchQuery.toLowerCase().trim()
    const matchesSearch = !q || 
      service.name.toLowerCase().includes(q) || 
      service.category.toLowerCase().includes(q) ||
      (service.description && service.description.toLowerCase().includes(q))
    
    return matchesDomain && matchesSubCat && matchesSearch
  })

  const currentDomainObj = selectedDomain !== 'Tous' ? findDomainById(selectedDomain) : null
  const pageTitle = currentDomainObj 
    ? `${currentDomainObj.name} au Bénin : Artisans Qualifiés & Tarifs | GoRéparr` 
    : 'Catalogue des Services & Dépannage à Domicile au Bénin | GoRéparr'
  const pageDescription = currentDomainObj
    ? `Réservez les meilleurs professionnels en ${currentDomainObj.name.toLowerCase()} à Cotonou, Calavi, Porto-Novo. Devis gratuit et intervention rapide garantie.`
    : 'Découvrez toutes nos prestations de plomberie, électricité, froid et climatisation, mécanique, beauté à domicile au Bénin avec tarifs encadrés.'

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 text-left">
      <SEOHead
        title={pageTitle}
        description={pageDescription}
        canonical={`https://goreparr.com/services${selectedDomain !== 'Tous' ? `?category=${selectedDomain}` : ''}`}
      />
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Title Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-md border border-orange-200">
                Grille Tarifaire Officielle Bénin
              </span>
              <span className="text-xs text-slate-400 font-bold">•</span>
              <span className="text-xs text-slate-500 font-semibold">{servicesList.length} prestations référencées</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Prestations & Tarifs GoRéparr
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Tarification forfaitaire garantie par prestation : aucun frais caché ni mauvaise surprise à domicile.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une prestation (ex: clim, vidange)..."
                className="w-full pl-10 pr-8 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20 font-medium"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Category Sidebar */}
          <div className="lg:col-span-4">
            <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-1.5 sticky top-24">
              <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Grands Domaines (6)
              </p>
              {officialCategories.map((cat) => {
                const active = selectedDomain === cat.id
                const IconComponent = cat.id === 'Tous' ? Sparkles : (domainIconMap[cat.id] || Wrench)
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedDomain(cat.id)
                      setSelectedSubCategory('Toutes')
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center justify-between ${
                      active 
                        ? 'bg-slate-900 text-white shadow-md'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IconComponent className={`w-4 h-4 shrink-0 ${active ? 'text-orange-400' : 'text-slate-400'}`} />
                      <span className="truncate">{cat.name}</span>
                    </div>
                    {active && <ChevronRight className="w-4 h-4 text-orange-400 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Services Grid */}
          <div className="lg:col-span-8 space-y-4">
            {/* Sous-catégories (Corps de métier) si un domaine est sélectionné */}
            {availableSubCategories.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {availableSubCategories.map((subCat) => {
                  const isActive = selectedSubCategory === subCat
                  return (
                    <button
                      key={subCat}
                      onClick={() => setSelectedSubCategory(subCat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {subCat}
                    </button>
                  )
                })}
              </div>
            )}

            {filteredServices.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
                <p className="font-bold text-slate-800 text-sm">Aucune prestation ne correspond à votre recherche.</p>
                <button 
                  onClick={() => { setSelectedDomain('Tous'); setSelectedSubCategory('Toutes'); setSearchQuery(''); }}
                  className="mt-3 text-xs font-bold text-orange-600 hover:underline"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredServices.map((service) => (
                  <div 
                    key={service.id}
                    className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs hover:border-orange-500 hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold text-orange-600 uppercase tracking-wider bg-orange-50 px-2.5 py-0.5 rounded-md border border-orange-200/60">
                          {service.category}
                        </span>
                        <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <BadgeCheck className="w-3 h-3 text-emerald-600" />
                          <span>Certifié</span>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-extrabold text-slate-900 text-sm sm:text-base group-hover:text-orange-600 transition-colors leading-snug">
                          {service.name}
                        </h3>
                        {service.description && (
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                            {service.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      {/* Price & ETA */}
                      <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50/50">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-medium">Tarif officiel</span>
                          <span className="text-base font-black text-slate-900">{service.formattedPrice}</span>
                        </div>

                        {service.estimated_time && (
                          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {service.estimated_time}
                          </span>
                        )}
                      </div>

                      {/* CTA Button */}
                      <div className="p-4 pt-2">
                        <Link to={`/dashboard/order?service=${encodeURIComponent(service.name)}`}>
                          <button className="w-full py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5">
                            <span>Commander cette prestation</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </Link>
                      </div>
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
