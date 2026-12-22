import { api } from './api'

export const DEFAULT_COMMISSION_RATE = 0.15

export const TRANSACTION_TYPES = Object.freeze({
  CLIENT_PAYMENT: 'client_payment',
  ARTISAN_PAYOUT: 'artisan_payout',
  PLATFORM_COMMISSION: 'platform_commission',
  REFUND: 'refund'
})

export const TRANSACTION_STATUSES = Object.freeze({
  PAID: 'paid',
  PENDING: 'pending',
  VERIFICATION_REQUIRED: 'verification_required',
  FAILED: 'failed',
  REFUNDED: 'refunded'
})

function normalizeStatus(rawStatus, isPaidFlag = false) {
  const s = String(rawStatus || '').toLowerCase().trim()
  if (['paid', 'approved', 'completed', 'success', 'succeeded', 'verified', 'valide', 'validé', 'payee', 'payée'].includes(s)) {
    return TRANSACTION_STATUSES.PAID
  }
  if (['refunded', 'rembourse', 'remboursé', 'remboursee'].includes(s)) {
    return TRANSACTION_STATUSES.REFUNDED
  }
  if (['verification_required', 'unverified'].includes(s)) {
    return TRANSACTION_STATUSES.VERIFICATION_REQUIRED
  }
  if (['failed', 'rejected', 'refuse', 'refusé', 'cancelled', 'canceled', 'annulee', 'annule'].includes(s)) {
    return TRANSACTION_STATUSES.FAILED
  }
  if (s.includes('rembours')) return TRANSACTION_STATUSES.REFUNDED
  if (s.includes('payé') || s.includes('paye') || s.includes('validé') || s.includes('valide')) return TRANSACTION_STATUSES.PAID
  if (s.includes('refus') || s.includes('échou') || s.includes('echou') || s.includes('annul')) return TRANSACTION_STATUSES.FAILED
  if (isPaidFlag) return TRANSACTION_STATUSES.PAID
  return TRANSACTION_STATUSES.PENDING
}

function normalizeTransactionType(raw) {
  const explicit = String(raw.transaction_type || raw.transactionType || '').toLowerCase().trim()
  if (Object.values(TRANSACTION_TYPES).includes(explicit)) return explicit
  const label = String(raw.type || '').toLowerCase().trim()
  if (Object.values(TRANSACTION_TYPES).includes(label)) return label
  if (label.includes('virement') || label.includes('payout') || label.includes('retrait')) return TRANSACTION_TYPES.ARTISAN_PAYOUT
  if (label.includes('rembours') || label.includes('refund')) return TRANSACTION_TYPES.REFUND
  if (label.includes('commission')) return TRANSACTION_TYPES.PLATFORM_COMMISSION
  return TRANSACTION_TYPES.CLIENT_PAYMENT
}

function normalizeGateway(raw) {
  const g = String(raw || '').toLowerCase().trim()
  if (g.includes('kkia')) return 'kkiapay'
  if (g.includes('saspay') || g.includes('ussd')) return 'saspay'
  if (g.includes('moov')) return 'moov_money'
  if (g.includes('mtn') || g.includes('momo')) return 'mtn_momo'
  if (g.includes('celt')) return 'celtiis_cash'
  if (g.includes('bank') || g.includes('banque') || g.includes('virement') || g.includes('card')) return 'bank'
  if (g.includes('cash') || g.includes('espece') || g.includes('espèce')) return 'cash'
  return 'saspay'
}

export function normalizeTransaction(raw = {}) {
  const amount = Math.round(Number(raw.amount ?? raw.price ?? raw.financials?.price ?? 0) || 0)
  const type = normalizeTransactionType(raw)

  const commissionAmount =
    raw.commission_amount !== undefined
      ? Math.round(Number(raw.commission_amount) || 0)
      : type === TRANSACTION_TYPES.CLIENT_PAYMENT
      ? Math.round(amount * DEFAULT_COMMISSION_RATE)
      : 0

  const artisanNetAmount =
    raw.artisan_net_amount !== undefined
      ? Math.round(Number(raw.artisan_net_amount) || 0)
      : type === TRANSACTION_TYPES.CLIENT_PAYMENT
      ? Math.max(0, amount - commissionAmount)
      : type === TRANSACTION_TYPES.ARTISAN_PAYOUT
      ? amount
      : 0

  const createdAt = raw.paid_at || raw.processed_at || raw.created_at || new Date().toISOString()
  const parsedDate = new Date(createdAt)
  const dateIso = Number.isNaN(parsedDate.getTime())
    ? new Date().toISOString().slice(0, 10)
    : parsedDate.toISOString().slice(0, 10)

  const orderRef = raw.order_ref || raw.order?.order_ref || (raw.order_id ? `GR-${raw.order_id}` : '')
  const reference = raw.reference || raw.transaction_ref || raw.payment_ref || raw.payout_ref || `TX-${raw.id || Date.now()}`

  return {
    id: String(raw.id || reference),
    reference: String(reference),
    orderRef: String(orderRef),
    type,
    status: normalizeStatus(raw.transaction_status || raw.transactionStatus || raw.status || raw.payment_status, Boolean(raw.paid_at)),
    amount,
    commissionAmount,
    artisanNetAmount,
    currency: raw.currency || 'FCFA',
    gateway: normalizeGateway(raw.gateway || raw.payment_method || raw.network || raw.channel),
    clientName: raw.client_name || raw.client?.name || raw.client || raw.order?.client?.name || '-',
    artisanName: raw.artisan_name || raw.artisan?.name || raw.artisan?.workshop_name || raw.artisan?.user?.name || raw.order?.artisan?.workshop_name || '-',
    serviceName: raw.service_name || raw.service || raw.order?.service_name || raw.description || 'Flux plateforme GoRéparr',
    createdAt,
    dateIso,
    rawOrder: raw.order || (type === TRANSACTION_TYPES.CLIENT_PAYMENT ? raw : null)
  }
}

export function buildTransactionsFromOrdersAndPayouts(orders = [], payouts = []) {
  const list = []

  for (const order of orders) {
    const amount = Math.round(Number(order?.financials?.price ?? order?.price ?? 0) || 0)
    if (amount <= 0 && !order?.paid_at && !order?.payment_ref) continue

    const isPaid = Boolean(order?.paid_at || order?.payment_ref)
    const rawOrderStatus = String(order?.status || '').toLowerCase()
    const txStatus = isPaid
      ? TRANSACTION_STATUSES.PAID
      : (rawOrderStatus === 'annulee' || rawOrderStatus === 'annule')
      ? TRANSACTION_STATUSES.FAILED
      : TRANSACTION_STATUSES.PENDING

    list.push(
      normalizeTransaction({
        id: `ord-${order.id}`,
        reference: order.payment_ref || `CMD-${order.order_ref || order.id}`,
        order_ref: order.order_ref || `GR-${order.id}`,
        type: TRANSACTION_TYPES.CLIENT_PAYMENT,
        status: txStatus,
        amount,
        gateway: order.payment_method || order.gateway || 'saspay',
        client_name: order.client?.name || order.client_name || 'Client GoRéparr',
        artisan_name: order.artisan?.workshop_name || order.artisan?.user?.name || 'En attente d\'assignation',
        service_name: order.service_name || order.domain || 'Prestation GoRéparr',
        paid_at: order.paid_at,
        created_at: order.created_at,
        order
      })
    )
  }

  for (const payout of payouts) {
    list.push(
      normalizeTransaction({
        id: `pay-${payout.id}`,
        reference: payout.payout_ref || `PAY-${payout.id}`,
        order_ref: payout.order_ref || '',
        type: TRANSACTION_TYPES.ARTISAN_PAYOUT,
        status: payout.status || 'pending',
        amount: payout.amount || 0,
        gateway: payout.network || payout.provider || 'mtn_momo',
        client_name: 'Trésorerie GoRéparr',
        artisan_name: payout.artisan?.workshop_name || payout.artisan?.user?.name || `Artisan #${payout.artisan_id || payout.id}`,
        service_name: `Virement artisan (${payout.phone || payout.destination || 'Mobile Money'})`,
        processed_at: payout.processed_at,
        created_at: payout.created_at
      })
    )
  }

  return list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
}

/**
 * Récupère toutes les transactions de la plateforme.
 * 1. Utilise GET /admin/transactions si disponible côté serveur.
 * 2. À défaut (404/405), agrège GET /admin/orders + GET /admin/payouts.
 */
export async function fetchAllTransactions({
  search = '',
  type = 'all',
  status = 'all',
  gateway = 'all',
  dateFrom = '',
  dateTo = '',
  perPage = 100,
  signal
} = {}) {
  const params = new URLSearchParams()
  params.set('per_page', String(perPage))
  if (search) params.set('search', search)
  if (type && type !== 'all') params.set('type', type)
  if (status && status !== 'all') params.set('status', status)
  if (gateway && gateway !== 'all') params.set('gateway', gateway)
  if (dateFrom) params.set('date_from', dateFrom)
  if (dateTo) params.set('date_to', dateTo)

  try {
    const res = await api.get(`/admin/transactions?${params.toString()}`, { signal, retries: 1 })
    const rawList = Array.isArray(res) ? res : (res?.transactions || res?.data || [])
    return {
      source: 'server',
      transactions: rawList.map(normalizeTransaction)
    }
  } catch (err) {
    if (err?.isAborted || signal?.aborted) throw err
    if (err?.status !== 404 && err?.status !== 405) {
      throw err
    }
  }

  const [ordersRes, payoutsRes] = await Promise.all([
    api.get(`/admin/orders?per_page=${perPage}`, { signal, retries: 1 }).catch(() => ({ data: [] })),
    api.get(`/admin/payouts?per_page=${perPage}`, { signal, retries: 1 }).catch(() => ({ data: [] }))
  ])

  const orders = Array.isArray(ordersRes) ? ordersRes : (ordersRes?.orders || ordersRes?.data || [])
  const payouts = Array.isArray(payoutsRes) ? payoutsRes : (payoutsRes?.payouts || payoutsRes?.data || [])

  return {
    source: 'orders_payouts_fallback',
    transactions: buildTransactionsFromOrdersAndPayouts(orders, payouts)
  }
}

export function filterTransactions(transactions = [], filters = {}) {
  const {
    search = '',
    type = 'all',
    status = 'all',
    gateway = 'all',
    dateFrom = '',
    dateTo = ''
  } = filters

  const q = String(search || '').trim().toLowerCase()

  return transactions.filter((tx) => {
    if (type !== 'all' && tx.type !== type) return false
    if (status !== 'all' && tx.status !== status) return false
    if (gateway !== 'all' && tx.gateway !== gateway) return false
    if (dateFrom && tx.dateIso < dateFrom) return false
    if (dateTo && tx.dateIso > dateTo) return false

    if (q) {
      const haystack = [
        tx.reference,
        tx.orderRef,
        tx.clientName,
        tx.artisanName,
        tx.serviceName,
        tx.gateway
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }

    return true
  })
}

export function computeTransactionsSummary(transactions = []) {
  let totalCollected = 0
  let totalCommissions = 0
  let totalPayouts = 0
  let paidCount = 0
  let pendingCount = 0
  let failedCount = 0

  for (const tx of transactions) {
    if (tx.status === TRANSACTION_STATUSES.PAID) {
      paidCount += 1
      if (tx.type === TRANSACTION_TYPES.CLIENT_PAYMENT) {
        totalCollected += tx.amount
        totalCommissions += tx.commissionAmount
      } else if (tx.type === TRANSACTION_TYPES.ARTISAN_PAYOUT) {
        totalPayouts += tx.amount
      }
    } else if (
      tx.status === TRANSACTION_STATUSES.PENDING ||
      tx.status === TRANSACTION_STATUSES.VERIFICATION_REQUIRED
    ) {
      pendingCount += 1
    } else if (tx.status === TRANSACTION_STATUSES.FAILED) {
      failedCount += 1
    }
  }

  return {
    count: transactions.length,
    totalCollected,
    totalCommissions,
    totalPayouts,
    paidCount,
    pendingCount,
    failedCount
  }
}

function escapeCsvCell(value) {
  let str = String(value ?? '')
  // Prévention contre l'injection de formules Excel (=, +, -, @)
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`
  }
  if (/[;"\r\n,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function transactionsToCsv(transactions = []) {
  const headers = [
    'Date',
    'Référence',
    'Commande',
    'Type',
    'Statut',
    'Passerelle',
    'Client',
    'Artisan',
    'Prestation',
    'Montant (FCFA)',
    'Commission (FCFA)',
    'Net Artisan (FCFA)'
  ]

  const rows = transactions.map((tx) => [
    tx.dateIso,
    tx.reference,
    tx.orderRef,
    tx.type,
    tx.status,
    tx.gateway,
    tx.clientName,
    tx.artisanName,
    tx.serviceName,
    tx.amount,
    tx.commissionAmount,
    tx.artisanNetAmount
  ])

  const csvBody = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(';'))
    .join('\n')

  return `\uFEFF${csvBody}`
}
