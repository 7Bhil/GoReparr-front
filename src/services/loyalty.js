import { api } from './api'

/**
 * Programme Fidélité GoRéparr :
 * - Palier : 10 commandes réglées sur le mois calendaire en cours
 * - Récompense : 1 bon de réduction de -10% (plafonné à 5 000 FCFA), valable 30 jours, usage unique
 * - Prêt pour le branchement backend (GET /client/loyalty & POST /coupons/validate) dès validation @Exauce13
 */
export const MONTHLY_LOYALTY_TARGET = 10
export const LOYALTY_DISCOUNT_PERCENT = 10
export const LOYALTY_MAX_DISCOUNT_FCFA = 5000
export const LOYALTY_VOUCHER_VALIDITY_DAYS = 30

const USED_VOUCHERS_KEY_PREFIX = 'goreparr_used_vouchers_'

function getUsedVouchersStorageKey(userId) {
  return `${USED_VOUCHERS_KEY_PREFIX}${userId || 'guest'}`
}

export function getLocallyUsedVouchers(userId) {
  if (typeof window === 'undefined' || !window.localStorage) return []
  try {
    const raw = window.localStorage.getItem(getUsedVouchersStorageKey(userId))
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function markVoucherUsedLocally(code, userId) {
  if (!code || typeof window === 'undefined' || !window.localStorage) return
  const normalized = String(code).trim().toUpperCase()
  const existing = getLocallyUsedVouchers(userId)
  if (!existing.includes(normalized)) {
    try {
      window.localStorage.setItem(
        getUsedVouchersStorageKey(userId),
        JSON.stringify([...existing, normalized])
      )
    } catch {
      // Ignore quota / private browsing errors
    }
  }
}

function isOrderCountedForLoyalty(order) {
  if (!order) return false
  const status = String(order.status || order.payment_status || '').toLowerCase()
  if (status === 'annulee' || status === 'annule' || status === 'cancelled' || status === 'refunded') {
    return false
  }
  return Boolean(
    order.isPaid ||
      order.paid_at ||
      order.paidAt ||
      order.payment_ref ||
      ['paid', 'payee', 'payée', 'verified', 'terminee', 'terminée', 'completed'].includes(status)
  )
}

function getOrderTimestamp(order) {
  const raw =
    order?.paid_at ||
    order?.paidAt ||
    order?.issuedAt ||
    order?.issued_at ||
    order?.created_at ||
    order?.createdAt
  if (!raw) return null
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}

export function extractServerUsedVoucherCodes(ordersOrInvoices = []) {
  if (!Array.isArray(ordersOrInvoices)) return []
  const codes = []
  for (const item of ordersOrInvoices) {
    const code = item?.coupon_code || item?.couponCode || item?.promo_code || item?.voucher_code || item?.discount_code
    if (code) codes.push(String(code).trim().toUpperCase())
  }
  return Array.from(new Set(codes))
}

/**
 * Calcule le statut mensuel de fidélité et les bons de réduction débloqués
 * à partir de la liste des commandes ou factures d'un client.
 */
export function computeMonthlyLoyaltyStatus(ordersOrInvoices = [], { now = new Date(), usedCodes = [] } = {}) {
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const monthKey = `${currentYear}${String(currentMonth + 1).padStart(2, '0')}`
  const monthLabel = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  const serverUsed = extractServerUsedVoucherCodes(ordersOrInvoices)
  const usedSet = new Set(
    [...serverUsed, ...(usedCodes || [])].map((c) => String(c).trim().toUpperCase())
  )

  const monthlyEligible = (Array.isArray(ordersOrInvoices) ? ordersOrInvoices : []).filter((item) => {
    if (!isOrderCountedForLoyalty(item)) return false
    const dt = getOrderTimestamp(item)
    if (!dt) return false
    return dt.getFullYear() === currentYear && dt.getMonth() === currentMonth
  })

  const monthlyOrderCount = monthlyEligible.length
  const vouchersEarnedCount = Math.floor(monthlyOrderCount / MONTHLY_LOYALTY_TARGET)
  const remainder = monthlyOrderCount % MONTHLY_LOYALTY_TARGET
  const progressInCycle =
    monthlyOrderCount > 0 && remainder === 0 ? MONTHLY_LOYALTY_TARGET : remainder
  const remainingForNextVoucher =
    remainder === 0 && monthlyOrderCount > 0
      ? MONTHLY_LOYALTY_TARGET
      : MONTHLY_LOYALTY_TARGET - remainder

  const expiryDate = new Date(now.getTime() + LOYALTY_VOUCHER_VALIDITY_DAYS * 24 * 60 * 60 * 1000)
  const expiresAtIso = expiryDate.toISOString()
  const expiresLabel = expiryDate.toLocaleDateString('fr-FR')

  const vouchers = []
  for (let tier = 1; tier <= vouchersEarnedCount; tier += 1) {
    const code = `FID-${monthKey}-${String(tier).padStart(2, '0')}`
    const isUsed = usedSet.has(code)
    vouchers.push({
      code,
      label: `Bon Fidélité -${LOYALTY_DISCOUNT_PERCENT}% (${tier * MONTHLY_LOYALTY_TARGET} cmd/mois)`,
      discountPercent: LOYALTY_DISCOUNT_PERCENT,
      maxDiscountFcfa: LOYALTY_MAX_DISCOUNT_FCFA,
      status: isUsed ? 'used' : 'active',
      expiresAt: expiresAtIso,
      expiresLabel,
      monthLabel
    })
  }

  const activeVouchers = vouchers.filter((v) => v.status === 'active')

  return {
    targetPerMonth: MONTHLY_LOYALTY_TARGET,
    discountPercent: LOYALTY_DISCOUNT_PERCENT,
    maxDiscountFcfa: LOYALTY_MAX_DISCOUNT_FCFA,
    monthLabel,
    monthlyOrderCount,
    progressInCycle,
    progressPercent: Math.min(100, Math.round((progressInCycle / MONTHLY_LOYALTY_TARGET) * 100)),
    remainingForNextVoucher,
    vouchersEarnedCount,
    vouchers,
    activeVouchers
  }
}

/**
 * Calcule le montant de réduction pour un bon valide sur un montant TTC donné.
 */
export function computeVoucherDiscount(amountTtc, voucher) {
  const gross = Math.max(0, Math.round(Number(amountTtc) || 0))
  if (!voucher || gross <= 0) {
    return { grossTtc: gross, discountAmount: 0, finalTtc: gross }
  }
  const percent = Number(voucher.discountPercent ?? LOYALTY_DISCOUNT_PERCENT)
  const cap = Number(voucher.maxDiscountFcfa ?? LOYALTY_MAX_DISCOUNT_FCFA)
  const rawDiscount = Math.round((gross * percent) / 100)
  const discountAmount = Math.min(gross, Math.min(rawDiscount, cap))
  return {
    grossTtc: gross,
    discountAmount,
    finalTtc: Math.max(0, gross - discountAmount)
  }
}

/**
 * Récupère le statut fidélité du client :
 * 1. Tente GET /client/loyalty (endpoint backend cible à valider avec @Exauce13)
 * 2. Fallback sur le calcul local à partir des commandes/factures du client
 */
export async function fetchClientLoyalty({ user = null, orders = null, signal } = {}) {
  try {
    const res = await api.get('/client/loyalty', { signal, retries: 1 })
    if (res && typeof res === 'object' && typeof res.monthlyOrderCount === 'number') {
      return { source: 'server', ...res }
    }
    if (res?.data && typeof res.data.monthlyOrderCount === 'number') {
      return { source: 'server', ...res.data }
    }
  } catch (err) {
    if (err?.isAborted || signal?.aborted) throw err
    if (err?.status && err.status !== 404 && err.status !== 405) {
      // Sur erreur autre que 404/405, on tente quand même le fallback local si orders est fourni
      if (!orders) throw err
    }
  }

  let sourceOrders = Array.isArray(orders) ? orders : null
  if (!sourceOrders) {
    try {
      const ordersRes = await api.get('/orders?per_page=100', { signal, retries: 1 })
      sourceOrders = Array.isArray(ordersRes)
        ? ordersRes
        : ordersRes?.orders || ordersRes?.data || []
    } catch {
      sourceOrders = []
    }
  }

  const serverUsedCodes = extractServerUsedVoucherCodes(sourceOrders)
  const localUsedCodes = getLocallyUsedVouchers(user?.id)
  const usedCodes = Array.from(new Set([...serverUsedCodes, ...localUsedCodes]))
  return {
    source: 'orders_synced',
    ...computeMonthlyLoyaltyStatus(sourceOrders, { usedCodes })
  }
}

/**
 * Valide un code promo / bon de réduction fidélité et calcule la remise nette.
 * Tente POST /coupons/validate si exposé côté backend, sinon valide contre les bons actifs du client.
 */
export async function validateAndApplyVoucher({
  code,
  amountTtc,
  availableVouchers = [],
  signal
}) {
  const normalized = String(code || '').trim().toUpperCase()
  if (!normalized) {
    return { valid: false, error: 'Veuillez saisir un code de bon de réduction.' }
  }

  try {
    const res = await api.post(
      '/coupons/validate',
      { code: normalized, amount_ttc: Math.round(Number(amountTtc) || 0) },
      { signal }
    )
    const payload = res?.data || res
    if (payload && payload.valid) {
      return {
        valid: true,
        source: 'server',
        code: normalized,
        label: payload.label || `Bon de réduction ${normalized}`,
        discountAmount: Math.max(0, Math.round(Number(payload.discount_amount ?? payload.discountAmount) || 0)),
        finalTtc: Math.max(0, Math.round(Number(payload.final_ttc ?? payload.finalTtc) || 0))
      }
    }
  } catch (err) {
    if (err?.isAborted || signal?.aborted) throw err
    if (err?.status && err.status !== 404 && err.status !== 405) {
      return {
        valid: false,
        error: err?.message || 'Ce code de réduction est invalide ou expiré.'
      }
    }
  }

  const match = (availableVouchers || []).find(
    (v) => String(v.code || '').trim().toUpperCase() === normalized
  )

  if (!match) {
    return {
      valid: false,
      error:
        'Code non reconnu. Effectuez 10 commandes dans le mois pour débloquer un bon fidélité (-10%).'
    }
  }

  if (match.status !== 'active') {
    return {
      valid: false,
      error: 'Ce bon de réduction a déjà été utilisé ou a expiré.'
    }
  }

  const { discountAmount, finalTtc } = computeVoucherDiscount(amountTtc, match)
  return {
    valid: true,
    source: 'loyalty_local',
    code: match.code,
    label: match.label,
    discountPercent: match.discountPercent,
    discountAmount,
    finalTtc
  }
}
