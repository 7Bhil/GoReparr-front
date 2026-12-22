import { api } from './api'

const ACTIVE_ORDER_STATUSES = new Set(['en_cours', 'en_route', 'en_attente'])

function extractSummaryCount(data) {
  if (!data || typeof data !== 'object') return null

  const candidates = [
    data.in_progress_count,
    data.in_progress,
    data.active_count,
    data.active,
    data.counts?.in_progress,
    data.counts?.active,
    data.data?.in_progress_count,
    data.data?.in_progress,
    data.data?.active_count,
    data.meta?.total,
    data.total
  ]

  for (const val of candidates) {
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      return val
    }
  }
  return null
}

/**
 * Récupère le compteur de commandes actives sans télécharger la liste complète des commandes.
 * 1. Utilise l'endpoint agrégé GET /orders/summary si disponible côté backend.
 * 2. À défaut (404/405), bascule sur une requête paginée légère (?status=...&per_page=1)
 *    en exploitant meta.total / total.
 */
export async function fetchInProgressOrdersCount({ signal } = {}) {
  try {
    const summary = await api.get('/orders/summary', { signal, retries: 1 })
    const summaryCount = extractSummaryCount(summary)
    if (summaryCount !== null) {
      return summaryCount
    }
  } catch (err) {
    if (err?.isAborted || signal?.aborted) {
      throw err
    }
    // Seuls 404/405 déclenchent la bascule vers la requête paginée légère
    if (err?.status !== 404 && err?.status !== 405) {
      throw err
    }
  }

  const paginated = await api.get('/orders?status=en_cours,en_route,en_attente&per_page=1', {
    signal,
    retries: 1
  })

  const totalCount = extractSummaryCount(paginated)
  if (totalCount !== null) {
    return totalCount
  }

  const list = Array.isArray(paginated)
    ? paginated
    : (paginated?.orders || paginated?.data || [])
  return list.filter((order) => ACTIVE_ORDER_STATUSES.has(order?.status)).length
}
