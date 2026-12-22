import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Wrench,
  Scissors,
  Brush,
  Car,
  Tv,
  ShoppingBag,
  ArrowRight,
  Clock,
  ChevronRight,
  BadgeCheck,
} from 'lucide-react'
import { DOMAINS_CONFIG, SERVICES_CATALOG, PRICING_MODES } from '@/data/servicesCatalog'
import BrandMotifPattern from './ui/BrandMotifPattern'

const ICON_MAP = {
  batiment: Wrench,
  beaute: Scissors,
  entretien: Brush,
  mecanique: Car,
  electronique: Tv,
  courses: ShoppingBag,
}

const DOMAIN_IMAGES = {
  batiment: '/images/services/batiment.webp',
  beaute: '/images/services/beaute.webp',
  entretien: '/images/services/entretien.webp',
  mecanique: '/images/services/mecanique.webp',
  electronique: '/images/services/electronique.webp',
  courses: '/images/services/courses.webp',
}

export default function Services() {
  const [activeDomainId, setActiveDomainId] = useState(DOMAINS_CONFIG[0]?.id || 'batiment')

  const domainCounts = useMemo(() => {
    const counts = {}
    for (const s of SERVICES_CATALOG) {
      counts[s.domain] = (counts[s.domain] || 0) + 1
    }
    return counts
  }, [])

  const activeDomain =
    DOMAINS_CONFIG.find((d) => d.id === activeDomainId) || DOMAINS_CONFIG[0]

  const featuredServices = useMemo(() => {
    return SERVICES_CATALOG.filter((s) => s.domain === activeDomain.id).slice(0, 4)
  }, [activeDomain.id])

  const ActiveIcon = ICON_MAP[activeDomain.id] || Wrench
  const activePhoto = DOMAIN_IMAGES[activeDomain.id] || DOMAIN_IMAGES.batiment

  return (
    <section
      id="services"
      className="relative bg-[#EBF0F6] text-[#0E2239] lg:min-h-[calc(100svh-74px)] flex flex-col justify-center py-14 sm:py-16 lg:py-20 border-b border-[#D6E0EB] overflow-hidden"
    >
      {/* Ultra-subtle Navy Motif on cool slate-blue ground */}
      <BrandMotifPattern variant="navy" opacity={0.022} size="540px" mask="edge-right" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-[#0E3864] leading-[1.06] tracking-[-0.03em] font-heading">
              Six corps de métiers, des tarifs connus avant d&apos;appeler.
            </h2>
            <p className="text-sm sm:text-base text-[#3D526B] leading-relaxed font-medium">
              Distinguez en un coup d&apos;œil les prestations à <strong>prix fixe</strong>, celles <strong>selon diagnostic</strong> (tarif indicatif) et celles <strong>sur devis</strong>.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {PRICING_MODES.map((mode) => (
                <span
                  key={mode.id}
                  title={mode.description}
                  className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-extrabold ${mode.badgeClass}`}
                >
                  {mode.label}
                </span>
              ))}
            </div>
          </div>

          <Link
            to="/services"
            className="group inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0E3864] hover:bg-[#082544] text-white font-extrabold text-xs transition-colors self-start md:self-auto font-heading shrink-0 shadow-sm"
          >
            <span>Catalogue complet ({SERVICES_CATALOG.length})</span>
            <ArrowRight className="w-4 h-4 text-[#FD6D00] gp-anim-arrow" />
          </Link>
        </div>

        {/* Interactive Split Explorer: Left Navy Rail with Activity Thumbnails + Right Photo & Live Tariff Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Navy Rail — Every domain shows its real photo thumbnail */}
          <div
            role="tablist"
            aria-label="Domaines d'intervention GoRéparr"
            className="lg:col-span-5 bg-[#0E3864] text-white rounded-3xl p-2.5 shadow-[0_20px_48px_-18px_rgba(14,56,100,0.35)] flex flex-col justify-between gap-1"
          >
            {DOMAINS_CONFIG.map((domain) => {
              const isActive = domain.id === activeDomain.id
              const count = domainCounts[domain.id] || 0
              const thumb = DOMAIN_IMAGES[domain.id] || DOMAIN_IMAGES.batiment

              return (
                <button
                  key={domain.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveDomainId(domain.id)}
                  className={`w-full text-left py-2.5 px-3 rounded-2xl transition-all flex items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-[#FD6D00] text-white shadow-sm'
                      : 'text-white/85 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-colors ${
                        isActive ? 'border-white' : 'border-white/20'
                      }`}
                    >
                      <img
                        src={thumb}
                        alt={domain.name}
                        className="w-full h-full object-cover"
                        loading="eager"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold leading-snug font-heading truncate">
                        {domain.name}
                      </p>
                      <p
                        className={`text-[11px] truncate font-medium mt-0.5 ${
                          isActive ? 'text-white/90' : 'text-white/60'
                        }`}
                      >
                        {domain.tagline}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-black tabular-nums shrink-0 ${
                      isActive ? 'bg-[#0E3864] text-white' : 'bg-white/10 text-white/75'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Right Panel: Vibrant Full-Width Activity Photo Banner + Live FCFA Tariff Sheet */}
          <div
            role="tabpanel"
            className="lg:col-span-7 bg-white text-[#0E2239] rounded-3xl border border-[#D6E0EB] shadow-[0_20px_48px_-20px_rgba(14,56,100,0.18)] overflow-hidden flex flex-col justify-between"
          >
            <div>
              {/* Full-Width Activity Photograph Header */}
              <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-[#0E3864]">
                <img
                  key={activeDomain.id}
                  src={activePhoto}
                  alt={activeDomain.name}
                  className="w-full h-full object-cover object-center transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#082544]/90 via-[#082544]/35 to-transparent"
                />

                <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#082544]/90 border border-white/20 text-[11px] font-extrabold text-white">
                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Garantie 30 jours</span>
                </div>

                <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-[#FD6D00] text-white flex items-center justify-center shrink-0 shadow-md">
                      <ActiveIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg sm:text-xl font-black text-white leading-tight font-heading truncate">
                        {activeDomain.name}
                      </h3>
                      <p className="text-xs text-white/80 font-semibold mt-0.5 tabular-nums">
                        {domainCounts[activeDomain.id] || 0} prestations au tarif officiel Bénin
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Real Prestation Rows */}
              <div className="divide-y divide-[#EEF2F7]">
                {featuredServices.map((service) => {
                  const modeMeta = PRICING_MODES.find((m) => m.id === service.pricingType) || PRICING_MODES[0]
                  return (
                    <div
                      key={service.id}
                      className="px-6 py-3.5 hover:bg-[#F4F7FB] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-[#0E3864] leading-snug font-heading">
                            {service.name}
                          </p>
                          <span className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${modeMeta.badgeClass}`}>
                            {service.pricingLabel}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#5B6F86] font-semibold">
                          <span>{service.category}</span>
                          {service.estimated_time && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3.5 h-3.5 text-[#FD6D00]" />
                              {service.estimated_time}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-left sm:text-right">
                          <span className="text-sm sm:text-base font-black text-[#0E3864] font-heading tabular-nums block">
                            {service.formattedPrice}
                          </span>
                          {service.pricingType !== 'fixed' && (
                            <span className="text-[10px] font-semibold text-[#5B6F86] block">
                              {service.pricingType === 'diagnostic' ? 'Confirmé après diagnostic' : 'Validation avant travaux'}
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/dashboard/order?service=${encodeURIComponent(service.name)}`}
                          className="group inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0E3864] hover:bg-[#FD6D00] text-white text-xs font-extrabold transition-colors font-heading"
                        >
                          <span>Commander</span>
                          <ChevronRight className="w-3.5 h-3.5 gp-anim-arrow" />
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[#F4F7FB] border-t border-[#DCE4EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#4A5D75]">
                Besoin d&apos;une autre prestation dans ce domaine ?
              </span>
              <Link
                to={`/services?category=${encodeURIComponent(activeDomain.id)}`}
                className="group inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FD6D00] hover:text-[#0E3864] transition-colors font-heading"
              >
                <span>Voir les {domainCounts[activeDomain.id] || 0} prestations</span>
                <ArrowRight className="w-4 h-4 gp-anim-arrow" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
