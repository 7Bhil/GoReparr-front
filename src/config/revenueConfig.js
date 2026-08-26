/**
 * Configuration du Modèle Économique & Moyen de Rétention GoRéparr
 * Définition des règles de commissionnement et des frais de plateforme
 */

export const fontConfig = {
  // 1. Commission sur chaque intervention d'artisan (ex: 10%)
  commissionRate: 0.10, // 10%
  
  // 2. Cotisation / Frais de service mensuels prélevés à chaque artisan partenaire
  monthlyArtisanSubscription: 500, // 500 FCFA / mois / artisan

  // 3. Devise principale
  currency: 'FCFA'
}

/**
 * Calcule la répartition financière d'une prestation
 * @param {number} orderPrice - Prix total payé par le client (ex: 10.000 FCFA)
 * @returns {Object} Répartition { clientPaid, adminCommission, artisanNet }
 */
export function calculateOrderFinancials(orderPrice = 15000) {
  const price = Number(orderPrice) || 0
  const adminCommission = Math.round(price * fontConfig.commissionRate)
  const artisanNet = price - adminCommission

  return {
    clientPaid: price,
    commissionRatePercent: fontConfig.commissionRate * 100,
    adminCommission,
    artisanNet
  }
}

/**
 * Calcule les revenus mensuels prévisionnels de la plateforme GoRéparr
 * @param {number} activeArtisansCount - Nombre d'artisans actifs
 * @param {number} totalOrdersVolume - Volume financier total des commandes du mois
 */
export function calculateMonthlyPlatformRevenue(activeArtisansCount = 50, totalOrdersVolume = 2500000) {
  const commissionsRevenue = Math.round(totalOrdersVolume * fontConfig.commissionRate)
  const subscriptionsRevenue = activeArtisansCount * fontConfig.monthlyArtisanSubscription
  const totalPlatformRevenue = commissionsRevenue + subscriptionsRevenue

  return {
    activeArtisansCount,
    totalOrdersVolume,
    commissionsRevenue,
    subscriptionsRevenue,
    totalPlatformRevenue,
    averageRevenuePerArtisan: activeArtisansCount ? Math.round(totalPlatformRevenue / activeArtisansCount) : 0
  }
}

export default fontConfig
