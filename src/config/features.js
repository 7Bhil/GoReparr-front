/**
 * Fonctionnalités V2 connectées au backend GoReparr-back feature/V2.
 * Activées par défaut ; peuvent être désactivées explicitement via VITE_ENABLE_V2_*=false.
 */
const flagEnabled = (value) => String(value ?? '').toLowerCase() !== 'false'

const getDefaultFeatureFlags = () => ({
  V2_REALTIME_ECHO: flagEnabled(import.meta.env.VITE_ENABLE_V2_REALTIME ?? 'true'),
  V2_ORDER_CHAT: flagEnabled(import.meta.env.VITE_ENABLE_V2_CHAT ?? 'true'),
  V2_ORDER_QUOTES: flagEnabled(import.meta.env.VITE_ENABLE_V2_QUOTES ?? 'true'),
  V2_ORDER_LOCATION_PUSH: flagEnabled(import.meta.env.VITE_ENABLE_V2_ORDER_LOCATION ?? 'true'),
  V2_LIFECYCLE_6_STATES: flagEnabled(import.meta.env.VITE_ENABLE_V2_LIFECYCLE ?? 'true'),
  V2_PROMO_CODES: flagEnabled(import.meta.env.VITE_ENABLE_V2_PROMO_CODES ?? 'true'),
  V2_REFERRAL: flagEnabled(import.meta.env.VITE_ENABLE_V2_REFERRAL ?? 'true'),
  V2_B2B_CONTRACTS: flagEnabled(import.meta.env.VITE_ENABLE_V2_B2B_CONTRACTS ?? 'true'),
  V2_FINANCE_ENDPOINTS: flagEnabled(import.meta.env.VITE_ENABLE_V2_FINANCE ?? 'true'),
})

export const FEATURE_FLAGS = getDefaultFeatureFlags()

export function resetFeatureFlagsForTests() {
  Object.assign(FEATURE_FLAGS, getDefaultFeatureFlags())
}

export default FEATURE_FLAGS
