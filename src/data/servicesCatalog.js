import rawServices from './servicesCatalog.json'

export const DOMAINS_CONFIG = [
  {
    id: 'batiment',
    name: 'Bâtiment, Dépannage & Maintenance',
    iconName: 'Wrench',
    tagline: 'Électricité, plomberie, maçonnerie, toiture, clim...',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    color: '#0E3864'
  },
  {
    id: 'beaute',
    name: 'Mode, Beauté & Bien-être',
    iconName: 'Scissors',
    tagline: 'Coiffure, esthétique, couture, maroquinerie à domicile...',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    color: '#E11D48'
  },
  {
    id: 'entretien',
    name: 'Entretien, Nettoyage & Confort',
    iconName: 'Brush',
    tagline: 'Ménage, pressing, jardinage, lavage auto, dératisation...',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    color: '#059669'
  },
  {
    id: 'mecanique',
    name: 'Mécanique & Mobilité',
    iconName: 'Car',
    tagline: 'Mécanique auto/moto, vidange, dépannage batterie, vulco...',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    color: '#D97706'
  },
  {
    id: 'electronique',
    name: 'Services Électroniques & Numériques',
    iconName: 'Tv',
    tagline: 'Réparation smartphone, TV, ordinateurs, électroménager...',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    color: '#4F46E5'
  },
  {
    id: 'courses',
    name: 'Courses & Autres Services',
    iconName: 'ShoppingBag',
    tagline: 'Pharmacie urgente, bouteille de gaz, courses marché...',
    badgeColor: 'bg-orange-50 text-orange-700 border-orange-200',
    color: '#FD6D00'
  }
]

const DIAGNOSTIC_PATTERN = /diagnostic|recherche.*panne|r[eé]paration|sur mesure|reconditionnement/i

export const PRICING_MODES = [
  {
    id: 'fixed',
    label: 'Prix fixe',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Tarif forfaitaire connu et garanti dès la commande.',
  },
  {
    id: 'diagnostic',
    label: 'Selon diagnostic',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Prix de base indicatif : montant définitif confirmé après diagnostic sur place.',
  },
  {
    id: 'quote',
    label: 'Sur devis',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Montant définitif établi sur devis validé par le client avant travaux.',
  },
]

/**
 * Normalise la tarification d'une prestation (prix fixe, selon diagnostic ou sur devis)
 * afin d'éviter qu'un prix indicatif ne soit interprété comme un montant définitif.
 */
export function classifyServicePricing(service = {}) {
  const isQuote = Boolean(service.is_quote_required)
  const numeric = isQuote ? 0 : Math.round(parseFloat(service.base_price) || 0)

  if (isQuote) {
    return {
      pricingType: 'quote',
      pricingLabel: 'Sur devis',
      pricingHint: 'Devis gratuit avant travaux — aucun paiement immédiat',
      numericPrice: 0,
      is_quote_required: true,
      formattedPrice: 'Sur devis',
    }
  }

  const rawType = String(service.pricing_type || '').toLowerCase()
  const isDiagnostic =
    rawType === 'diagnostic' ||
    (rawType !== 'fixed' &&
      (DIAGNOSTIC_PATTERN.test(service.name || '') ||
        String(service.estimated_time || '').toLowerCase().includes('sur mesure')))

  if (isDiagnostic) {
    return {
      pricingType: 'diagnostic',
      pricingLabel: 'Selon diagnostic',
      pricingHint: 'Tarif indicatif hors pièces — confirmé après diagnostic',
      numericPrice: numeric,
      is_quote_required: false,
      formattedPrice: numeric > 0 ? `À partir de ${numeric.toLocaleString('fr-FR')} FCFA` : 'Selon diagnostic',
    }
  }

  return {
    pricingType: 'fixed',
    pricingLabel: 'Prix fixe',
    pricingHint: 'Tarif forfaitaire garanti à l’avance',
    numericPrice: numeric,
    is_quote_required: false,
    formattedPrice: service.formatted_price || `${numeric.toLocaleString('fr-FR')} FCFA`,
  }
}

export const SERVICES_CATALOG = rawServices.map((s) => ({
  ...s,
  ...classifyServicePricing(s),
}))

export const getServicesByDomain = (domainId) => {
  return SERVICES_CATALOG.filter(s => s.domain === domainId)
}

export const getCategoriesByDomain = (domainId) => {
  const domainServices = getServicesByDomain(domainId)
  const categories = [...new Set(domainServices.map(s => s.category))]
  return categories
}

export const findServiceById = (id) => {
  return SERVICES_CATALOG.find(s => s.id === Number(id))
}

export const findDomainById = (domainId) => {
  return DOMAINS_CONFIG.find(d => d.id === domainId) || DOMAINS_CONFIG[0]
}
