import { FEATURE_FLAGS } from '@/config/features'

export const ORDER_STATUS_SEQUENCE = [
  'en_attente',
  'assigne',
  'en_route',
  'sur_place',
  'terminee',
  'cloturee',
]

const STATUS_ALIASES = {
  termine: 'terminee',
  annule: 'annulee',
}

export function normalizeOrderStatus(rawStatus) {
  const value = String(rawStatus || 'en_attente').toLowerCase().trim()
  if (value === 'en_cours') {
    return FEATURE_FLAGS.V2_LIFECYCLE_6_STATES ? 'assigne' : 'en_cours'
  }
  return STATUS_ALIASES[value] || value
}

export const ORDER_STATUS_META = {
  en_attente: {
    key: 'en_attente',
    label: "En attente d'artisan",
    shortLabel: 'En attente',
    stepIndex: 0,
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
  },
  en_cours: {
    key: 'en_cours',
    label: 'Intervention en cours',
    shortLabel: 'En cours',
    stepIndex: 2,
    badgeClass: 'bg-orange-100 text-orange-800 border border-orange-200',
  },
  assigne: {
    key: 'assigne',
    label: 'Artisan assigné',
    shortLabel: 'Assignée',
    stepIndex: 1,
    badgeClass: 'bg-sky-100 text-sky-800 border border-sky-200',
  },
  en_route: {
    key: 'en_route',
    label: 'Artisan en route',
    shortLabel: 'En route',
    stepIndex: 2,
    badgeClass: 'bg-orange-100 text-orange-800 border border-orange-200',
  },
  sur_place: {
    key: 'sur_place',
    label: 'Sur place (Intervention)',
    shortLabel: 'Sur place',
    stepIndex: 3,
    badgeClass: 'bg-indigo-100 text-indigo-800 border border-indigo-200',
  },
  terminee: {
    key: 'terminee',
    label: 'Terminée (À clôturer)',
    shortLabel: 'Terminée',
    stepIndex: 4,
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  },
  cloturee: {
    key: 'cloturee',
    label: 'Clôturée & Validée',
    shortLabel: 'Clôturée',
    stepIndex: 5,
    badgeClass: 'bg-emerald-700 text-white border border-emerald-800',
  },
  annulee: {
    key: 'annulee',
    label: 'Annulée',
    shortLabel: 'Annulée',
    stepIndex: -1,
    badgeClass: 'bg-red-100 text-red-800 border border-red-200',
  },
}

export function getOrderStatusMeta(rawStatus) {
  const normalized = normalizeOrderStatus(rawStatus)
  return ORDER_STATUS_META[normalized] || ORDER_STATUS_META.en_attente
}

const ARTISAN_TRANSITION_MAP = {
  en_attente: [
    { nextStatus: 'assigne', label: 'Accepter la mission', tone: 'orange' },
  ],
  assigne: [
    { nextStatus: 'en_route', label: 'Partir en route', tone: 'blue' },
  ],
  en_route: [
    { nextStatus: 'sur_place', label: 'Confirmer arrivée sur place', tone: 'indigo' },
  ],
  sur_place: [
    { nextStatus: 'terminee', label: 'Marquer terminée', tone: 'emerald' },
  ],
}

const ARTISAN_LEGACY_TRANSITION_MAP = {
  en_attente: [
    { nextStatus: 'en_cours', label: 'Accepter / Démarrer', tone: 'orange' },
  ],
  en_cours: [
    { nextStatus: 'terminee', label: 'Marquer terminée', tone: 'emerald' },
  ],
}

export function getNextArtisanTransitions(rawStatus, useSixStates = FEATURE_FLAGS.V2_LIFECYCLE_6_STATES) {
  const value = String(rawStatus || 'en_attente').toLowerCase().trim()
  const normalized = STATUS_ALIASES[value] || value
  if (!useSixStates) {
    return ARTISAN_LEGACY_TRANSITION_MAP[normalized] || []
  }
  return ARTISAN_TRANSITION_MAP[normalized] || []
}

export function canClientCloseOrder(rawStatus) {
  return normalizeOrderStatus(rawStatus) === 'terminee'
}

export function buildOrderTimelineSteps(rawStatus) {
  const normalized = normalizeOrderStatus(rawStatus)
  const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(normalized)

  const definitions = [
    { key: 'en_attente', num: 1, label: 'En attente' },
    { key: 'assigne', num: 2, label: 'Assignée' },
    { key: 'en_route', num: 3, label: 'En route' },
    { key: 'sur_place', num: 4, label: 'Sur place' },
    { key: 'terminee', num: 5, label: 'Terminée' },
    { key: 'cloturee', num: 6, label: 'Clôturée' },
  ]

  return definitions.map((def, idx) => ({
    ...def,
    done: normalized !== 'annulee' && currentIdx >= idx,
    active: normalized !== 'annulee' && currentIdx === idx,
  }))
}

export function getOfferCountdown(expiresAt, nowMs = Date.now()) {
  if (!expiresAt) return null
  const expiryMs = new Date(expiresAt).getTime()
  if (Number.isNaN(expiryMs)) return null

  const diffSeconds = Math.max(0, Math.ceil((expiryMs - nowMs) / 1000))
  const minutes = Math.floor(diffSeconds / 60)
  const seconds = diffSeconds % 60
  return {
    totalSeconds: diffSeconds,
    isExpired: diffSeconds <= 0,
    isUrgent: diffSeconds > 0 && diffSeconds <= 20,
    formatted: `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
  }
}

export function computeHaversineKm(lat1, lon1, lat2, lon2) {
  const values = [lat1, lon1, lat2, lon2].map(Number)
  if (values.some((v) => !Number.isFinite(v))) return null
  const [aLat, aLon, bLat, bLon] = values
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(bLat - aLat)
  const dLon = toRad(bLon - aLon)
  const sinLat = Math.sin(dLat / 2)
  const sinLon = Math.sin(dLon / 2)
  const h = sinLat * sinLat + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * sinLon * sinLon
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}
