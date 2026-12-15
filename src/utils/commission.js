/**
 * Résout la ventilation financière d'une commande / prestation
 * uniquement à partir des valeurs retournées par le serveur (grille Haversine 12% / 10% / 8% ou taux exact).
 * Aucun pourcentage fixe n'est codé en dur dans les libellés.
 */
export function resolveOrderCommission(order = {}) {
  const financials = order?.financials || {}
  const price = Number(financials.price ?? order?.price ?? 0) || 0

  const rawNet = financials.artisan_payout_amount ?? order?.artisan_payout_amount
  const rawCommission = financials.commission_amount ?? order?.commission_amount
  const rawRate =
    financials.commission_rate ??
    financials.commission_percent ??
    order?.commission_rate ??
    order?.commission_percent

  let ratePercent = null
  if (rawRate !== undefined && rawRate !== null && rawRate !== '') {
    const num = Number(rawRate)
    if (Number.isFinite(num)) {
      ratePercent = num > 0 && num <= 1 ? Math.round(num * 1000) / 10 : Math.round(num * 10) / 10
    }
  } else if (price > 0 && rawCommission !== undefined && rawCommission !== null) {
    ratePercent = Math.round((Number(rawCommission) / price) * 1000) / 10
  } else if (price > 0 && rawNet !== undefined && rawNet !== null) {
    ratePercent = Math.round(((price - Number(rawNet)) / price) * 1000) / 10
  }

  const netAmount =
    rawNet !== undefined && rawNet !== null
      ? Number(rawNet)
      : rawCommission !== undefined && rawCommission !== null && price > 0
      ? Math.max(0, price - Number(rawCommission))
      : null

  const commissionAmount =
    rawCommission !== undefined && rawCommission !== null
      ? Number(rawCommission)
      : netAmount !== null && price > 0
      ? Math.max(0, price - netAmount)
      : null

  const netPercent =
    ratePercent !== null ? Math.round((100 - ratePercent) * 10) / 10 : null

  return {
    price,
    commissionRatePercent: ratePercent,
    netPercent,
    commissionAmount,
    netAmount,
  }
}

export function formatCommissionRateLabel(ratePercent, prefix = 'Commission') {
  if (ratePercent === null || ratePercent === undefined) {
    return `${prefix} (taux serveur)`
  }
  return `${prefix} (${ratePercent}%)`
}

export function formatNetRateLabel(netPercent, prefix = 'Net Artisan') {
  if (netPercent === null || netPercent === undefined) {
    return prefix
  }
  return `${prefix} (${netPercent}%)`
}
