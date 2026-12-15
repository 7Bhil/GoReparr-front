import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/ui/SEOHead'
import BrandMotifPattern from '@/components/ui/BrandMotifPattern'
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
  X,
  ShieldCheck,
} from 'lucide-react'
import {
  DOMAINS_CONFIG,
  SERVICES_CATALOG,
  PRICING_MODES,
  classifyServicePricing,
  getCategoriesByDomain,
  findDomainById,
} from '@/data/servicesCatalog'
import { api } from '@/services/api'

function resolveDomainParam(raw) {
  if (!raw || raw === 'Tous') return 'Tous'
  const normalized = raw.trim().toLowerCase()
  const byId = DOMAINS_CONFIG.find((d) => d.id.toLowerCase() === normalized)
  if (byId) return byId.id
  const byName = DOMAINS_CONFIG.find((d) => d.name.toLowerCase() === normalized)
  if (byName) return byName.id
  return 'Tous'
}

const DOMAIN_ICON_MAP = {
  batiment: Wrench,
  beaute: Scissors,
  entretien: Brush,
  mecanique: Car,
  electronique: Tv,
  courses: ShoppingBag,
}

export default function ServicesPage() {
  const [searchParams] = useSearchParams()
  const [servicesList, setServicesList] = useState(SERVICES_CATALOG)
  const [selectedDomain, setSelectedDomain] = useState(() =>
    resolveDomainParam(searchParams.get('category'))
  )
  const [selectedSubCategory, setSelectedSubCategory] = useState('Toutes')
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '')

  useEffect(() => {
    setSelectedDomain(resolveDomainParam(searchParams.get('category')))
    setSelectedSubCategory('Toutes')
    setSearchQuery(searchParams.get('search') || '')
  }, [searchParams])

  useEffect(() => {
    let isMounted = true
    api
      .get('/services')
      .then((res) => {
        if (!isMounted) return
        const list = res?.data || (Array.isArray(res) ? res : [])
        if (list && list.length > 0) {
          const mapped = list.map((s) => ({
            ...s,
            ...classifyServicePricing(s),
          }))
          setServicesList(mapped)
        }
      })
      .catch(() => {})

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (selectedDomain && selectedDomain !== 'Tous') {
      const dom = findDomainById(selectedDomain)
      document.title = `${dom.name} | GoRéparr Bénin`
    } else {
      document.title = 'Catalogue des Prestations & Tarifs Officiels | GoRéparr Bénin'
    }
  }, [selectedDomain])

  const officialCategories = [{ id: 'Tous', name: 'Tous les domaines' }, ...DOMAINS_CONFIG]

  const availableSubCategories =
    selectedDomain !== 'Tous' ? ['Toutes', ...getCategoriesByDomain(selectedDomain)] : []

  const filteredServices = servicesList.filter((service) => {
    const matchesDomain = selectedDomain === 'Tous' || service.domain === selectedDomain
    const matchesSubCat =
      selectedDomain === 'Tous' ||
      selectedSubCategory === 'Toutes' ||
      service.category === selectedSubCategory
    const q = searchQuery.toLowerCase().trim()
    const matchesSearch =
      !q ||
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
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col text-[#0E2239] text-left font-sans">
      <SEOHead
        title={pageTitle}
        description={pageDescription}
        canonical={`https://goreparr.com/services${selectedDomain !== 'Tous' ? `?category=${selectedDomain}` : ''}`}
      />
      <Header />

      {/* Editorial Navy Catalog Banner with subtle GoRéparr White Motif */}
      <section className="relative bg-[#0E3864] text-white border-b-4 border-[#FD6D00] overflow-hidden">
        <BrandMotifPattern variant="white" opacity={0.028} size="500px" mask="edge-right" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-[-0.025em] leading-tight font-heading">
                {currentDomainObj ? currentDomainObj.name : 'Catalogue des prestations'}
              </h1>
              <p className="text-sm sm:text-base text-white/80 font-medium leading-relaxed">
                Tarification forfaitaire officielle en FCFA —{' '}
                <span className="text-[#FD6D00] font-extrabold tabular-nums">
                  {servicesList.length} prestations
                </span>{' '}
                réalisées par des artisans vérifiés, garantie 30 jours incluse.
              </p>
            </div>

            {/* Search Input */}
            <div className="w-full lg:w-96">
              <div className="relative">
                <Search className="w-4 h-4 text-[#4A5D75] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher (ex: clim, plombier, vidange)..."
                  aria-label="Rechercher une prestation"
                  className="w-full pl-11 pr-10 py-3.5 bg-white text-[#10223A] border border-white/20 rounded-xl text-xs sm:text-sm font-semibold placeholder-[#64768C] focus:outline-none focus:ring-2 focus:ring-[#FD6D00] shadow-editorial-md"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Effacer la recherche"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64768C] hover:text-[#0E3864] p-0.5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 relative overflow-x-clip">
        <BrandMotifPattern variant="navy" opacity={0.018} size="540px" mask="edge-left" />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          {/* Mobile Horizontal Domain Selector */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-4 mb-4 scrollbar-none">
            {officialCategories.map((cat) => {
              const active = selectedDomain === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedDomain(cat.id)
                    setSelectedSubCategory('Toutes')
                  }}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors font-heading shrink-0 ${
                    active
                      ? 'bg-[#0E3864] text-white shadow-sm'
                      : 'bg-white border border-[#E6E0D6] text-[#0E3864] hover:border-[#FD6D00]'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Desktop Sticky Domain Sidebar */}
            <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
              <div className="bg-white p-4 rounded-2xl border border-[#E6E0D6] shadow-editorial-sm space-y-1.5">
                <p className="px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#64768C] font-heading">
                  Domaines (6)
                </p>
                {officialCategories.map((cat) => {
                  const active = selectedDomain === cat.id
                  const IconComponent =
                    cat.id === 'Tous' ? Sparkles : DOMAIN_ICON_MAP[cat.id] || Wrench
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedDomain(cat.id)
                        setSelectedSubCategory('Toutes')
                      }}
                      className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-extrabold transition-colors flex items-center justify-between gap-2 font-heading ${
                        active
                          ? 'bg-[#0E3864] text-white shadow-sm'
                          : 'text-[#10223A] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <IconComponent
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#FD6D00]' : 'text-[#4A5D75]'
                          }`}
                        />
                        <span className="truncate">{cat.name}</span>
                      </div>
                      {active && <ChevronRight className="w-4 h-4 text-[#FD6D00] shrink-0" />}
                    </button>
                  )
                })}
              </div>

              <div className="bg-[#F2EFE9] border border-[#E6E0D6] rounded-2xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0E3864] font-heading">
                  <ShieldCheck className="w-4 h-4 text-[#FD6D00]" />
                  <span>Garantie GoRéparr 30 jours</span>
                </div>
                <p className="text-xs text-[#4A5D75] leading-relaxed font-medium">
                  Les prestations à <strong>prix fixe</strong> sont garanties à l&apos;avance ; celles <strong>selon diagnostic</strong> ou <strong>sur devis</strong> sont confirmées avec vous avant le début des travaux.
                </p>
              </div>
            </aside>

            {/* Right Services Grid */}
            <div className="lg:col-span-8 space-y-5">
              {/* Results Count & Active Filters Summary */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-bold text-[#4A5D75] tabular-nums">
                  <span className="text-[#0E3864] font-black">{filteredServices.length}</span>{' '}
                  prestation{filteredServices.length > 1 ? 's' : ''} disponible
                  {filteredServices.length > 1 ? 's' : ''}
                </p>
                {(selectedDomain !== 'Tous' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDomain('Tous')
                      setSelectedSubCategory('Toutes')
                      setSearchQuery('')
                    }}
                    className="text-xs font-extrabold text-[#FD6D00] hover:underline font-heading"
                  >
                    Réinitialiser les filtres
                  </button>
                )}
              </div>

              {/* Subcategory Pills */}
              {availableSubCategories.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {availableSubCategories.map((subCat) => {
                    const isActive = selectedSubCategory === subCat
                    return (
                      <button
                        key={subCat}
                        type="button"
                        onClick={() => setSelectedSubCategory(subCat)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors font-heading ${
                          isActive
                            ? 'bg-[#FD6D00] text-white shadow-sm'
                            : 'bg-white border border-[#E6E0D6] text-[#4A5D75] hover:border-[#0E3864] hover:text-[#0E3864]'
                        }`}
                      >
                        {subCat}
                      </button>
                    )
                  })}
                </div>
              )}

              {filteredServices.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-[#E6E0D6] shadow-editorial-sm space-y-3">
                  <p className="font-extrabold text-[#0E3864] text-base font-heading">
                    Aucune prestation ne correspond à votre recherche.
                  </p>
                  <p className="text-xs text-[#4A5D75] font-medium">
                    Essayez un autre mot-clé (ex: plomberie, climatisation, électricité) ou explorez tous les domaines.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDomain('Tous')
                      setSelectedSubCategory('Toutes')
                      setSearchQuery('')
                    }}
                    className="mt-2 inline-flex items-center px-5 py-2.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white text-xs font-extrabold transition-colors font-heading"
                  >
                    Voir toutes les prestations
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  {filteredServices.map((service) => {
                    const modeMeta =
                      PRICING_MODES.find((m) => m.id === service.pricingType) || PRICING_MODES[0]
                    return (
                      <div
                        key={service.id}
                        className="group bg-white rounded-2xl border border-[#E6E0D6] border-t-[3px] border-t-[#0E3864] hover:border-t-[#FD6D00] overflow-hidden shadow-editorial-sm hover:shadow-editorial-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                      >
                        <div className="p-5 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#0E3864] bg-[#FAF8F5] px-2.5 py-1 rounded-lg border border-[#E6E0D6]">
                              {service.category}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-lg border shrink-0 ${modeMeta.badgeClass}`}
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>{service.pricingLabel}</span>
                            </span>
                          </div>

                          <div>
                            <h2 className="font-black text-[#0E3864] text-base group-hover:text-[#FD6D00] transition-colors leading-snug font-heading">
                              {service.name}
                            </h2>
                            {service.description && (
                              <p className="text-xs text-[#4A5D75] mt-1.5 leading-relaxed line-clamp-2 font-medium">
                                {service.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <div className="px-5 py-3.5 border-t border-[#F2EFE9] flex items-center justify-between gap-2 text-xs bg-[#FAF8F5]/75">
                            <div>
                              <span className="text-[10px] text-[#64768C] block font-bold uppercase tracking-wider">
                                {service.pricingType === 'fixed'
                                  ? 'Prix fixe garanti'
                                  : service.pricingType === 'diagnostic'
                                  ? 'Tarif indicatif (hors pièces)'
                                  : 'Estimation sur place'}
                              </span>
                              <span className="text-base font-black text-[#0E3864] font-heading tabular-nums">
                                {service.formattedPrice}
                              </span>
                            </div>

                            {service.estimated_time && (
                              <span className="text-xs font-bold text-[#4A5D75] flex items-center gap-1 tabular-nums shrink-0">
                                <Clock className="w-3.5 h-3.5 text-[#FD6D00]" />
                                {service.estimated_time}
                              </span>
                            )}
                          </div>

                          <div className="p-4 pt-3 bg-white">
                            <Link
                              to={`/dashboard/order?service=${encodeURIComponent(service.name)}`}
                              className="w-full py-2.5 px-4 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-xs transition-colors flex items-center justify-center gap-1.5 font-heading"
                            >
                              <span>Commander cette prestation</span>
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
