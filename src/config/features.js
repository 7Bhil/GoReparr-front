/**
 * Activation des fonctionnalités V2 dépendant d'endpoints ou canaux backend non encore
 * déployés sur GoReparr-back/develop.
 * Tant que les variables VITE_ENABLE_V2_* ne sont pas définies à 'true', les écrans/appels
 * concernés restent masqués pour éviter toute requête vers des routes inexistantes.
 */
const getDefaultFeatureFlags = () => ({
  V2_REALTIME_ECHO: import.meta.env.VITE_ENABLE_V2_REALTIME === 'true',
  V2_ORDER_CHAT: import.meta.env.VITE_ENABLE_V2_CHAT === 'true',
  V2_ORDER_QUOTES: import.meta.env.VITE_ENABLE_V2_QUOTES === 'true',
  V2_ORDER_LOCATION_PUSH: import.meta.env.VITE_ENABLE_V2_ORDER_LOCATION === 'true',
  V2_LIFECYCLE_6_STATES: import.meta.env.VITE_ENABLE_V2_LIFECYCLE === 'true',
  V2_PROMO_CODES: import.meta.env.VITE_ENABLE_V2_PROMO_CODES === 'true',
  V2_REFERRAL: import.meta.env.VITE_ENABLE_V2_REFERRAL === 'true',
  V2_B2B_CONTRACTS: import.meta.env.VITE_ENABLE_V2_B2B_CONTRACTS === 'true',
  V2_FINANCE_ENDPOINTS: import.meta.env.VITE_ENABLE_V2_FINANCE === 'true',
})

export const FEATURE_FLAGS = getDefaultFeatureFlags()

export function resetFeatureFlagsForTests() {
  Object.assign(FEATURE_FLAGS, getDefaultFeatureFlags())
}

export default FEATURE_FLAGS
