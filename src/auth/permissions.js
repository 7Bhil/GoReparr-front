/**
 * Centralisation frontend des rôles et capacités d'interface.
 *
 * IMPORTANT SÉCURITÉ :
 * Ce module sert uniquement à la navigation et à l'affichage UI.
 * Il ne constitue JAMAIS un mécanisme d'autorisation : chaque endpoint API
 * doit vérifier indépendamment l'identité et les permissions côté serveur.
 */

export const ROLES = Object.freeze({
  CLIENT: 'client',
  ARTISAN: 'artisan',
  ADMIN: 'admin',
  MODERATOR: 'moderator',
  SUPPORT: 'support',
  FINANCE: 'finance',
  WHOLESALER: 'wholesaler',
  BLOG_EDITOR: 'blog_editor',
  DEV: 'dev',
  DEVELOPER: 'developer'
})

export const CAPABILITIES = Object.freeze({
  PORTAL_CLIENT: 'portal:client',
  PORTAL_ARTISAN: 'portal:artisan',
  PORTAL_ADMIN: 'portal:admin',
  PORTAL_MODERATION: 'portal:moderation',
  PORTAL_SUPPORT: 'portal:support',
  PORTAL_FINANCE: 'portal:finance',
  PORTAL_WHOLESALER: 'portal:wholesaler',
  PORTAL_EDITORIAL: 'portal:editorial',
  PORTAL_DEV: 'portal:dev',
  DEV_HEALTH: 'dev:health',
  DEV_LOGS: 'dev:logs',
  DEV_CACHE_CLEAR: 'dev:cache_clear',
  DEV_LOGS_CLEAR: 'dev:logs_clear',
  BILLING_INVOICES_VIEW: 'billing:invoices:view',
  BILLING_TRANSACTIONS_VIEW: 'billing:transactions:view',
  FINANCE_ACCOUNTING_AUTO_POST: 'finance:accounting:auto_post',
  FINANCE_ACCOUNTING_EXPORT: 'finance:accounting:export'
})

export const ROLE_CAPABILITIES = Object.freeze({
  [ROLES.CLIENT]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.BILLING_INVOICES_VIEW
  ],
  [ROLES.ARTISAN]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_ARTISAN,
    CAPABILITIES.BILLING_INVOICES_VIEW
  ],
  [ROLES.MODERATOR]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_MODERATION,
    CAPABILITIES.BILLING_INVOICES_VIEW
  ],
  [ROLES.SUPPORT]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_SUPPORT,
    CAPABILITIES.BILLING_INVOICES_VIEW
  ],
  [ROLES.FINANCE]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_FINANCE,
    CAPABILITIES.BILLING_INVOICES_VIEW,
    CAPABILITIES.BILLING_TRANSACTIONS_VIEW,
    CAPABILITIES.FINANCE_ACCOUNTING_AUTO_POST,
    CAPABILITIES.FINANCE_ACCOUNTING_EXPORT
  ],
  [ROLES.WHOLESALER]: [
    CAPABILITIES.PORTAL_WHOLESALER
  ],
  [ROLES.BLOG_EDITOR]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_EDITORIAL,
    CAPABILITIES.BILLING_INVOICES_VIEW
  ],
  // Le backend peut stocker le rôle rédacteur sous « editor » (seeders / création staff).
  editor: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_EDITORIAL,
    CAPABILITIES.BILLING_INVOICES_VIEW
  ],
  [ROLES.ADMIN]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_ARTISAN,
    CAPABILITIES.PORTAL_ADMIN,
    CAPABILITIES.PORTAL_MODERATION,
    CAPABILITIES.PORTAL_SUPPORT,
    CAPABILITIES.PORTAL_FINANCE,
    CAPABILITIES.PORTAL_WHOLESALER,
    CAPABILITIES.PORTAL_EDITORIAL,
    CAPABILITIES.BILLING_INVOICES_VIEW,
    CAPABILITIES.BILLING_TRANSACTIONS_VIEW,
    CAPABILITIES.FINANCE_ACCOUNTING_AUTO_POST,
    CAPABILITIES.FINANCE_ACCOUNTING_EXPORT
  ],
  [ROLES.DEV]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_ADMIN,
    CAPABILITIES.PORTAL_DEV,
    CAPABILITIES.DEV_HEALTH,
    CAPABILITIES.DEV_LOGS,
    CAPABILITIES.DEV_CACHE_CLEAR,
    CAPABILITIES.DEV_LOGS_CLEAR,
    CAPABILITIES.BILLING_INVOICES_VIEW,
    CAPABILITIES.BILLING_TRANSACTIONS_VIEW
  ],
  [ROLES.DEVELOPER]: [
    CAPABILITIES.PORTAL_CLIENT,
    CAPABILITIES.PORTAL_ADMIN,
    CAPABILITIES.PORTAL_DEV,
    CAPABILITIES.DEV_HEALTH,
    CAPABILITIES.DEV_LOGS,
    CAPABILITIES.DEV_CACHE_CLEAR,
    CAPABILITIES.DEV_LOGS_CLEAR,
    CAPABILITIES.BILLING_INVOICES_VIEW,
    CAPABILITIES.BILLING_TRANSACTIONS_VIEW
  ]
})

const PRIVILEGED_ROLES = new Set([
  ROLES.ADMIN,
  ROLES.MODERATOR,
  ROLES.SUPPORT,
  ROLES.FINANCE,
  ROLES.BLOG_EDITOR,
  ROLES.DEV,
  ROLES.DEVELOPER
])

const TECHNICAL_DEV_ROLES = new Set([ROLES.DEV, ROLES.DEVELOPER])

export function getUserRole(user) {
  if (!user || typeof user !== 'object') return null
  return typeof user.role === 'string' ? user.role.toLowerCase().trim() : null
}

export function getUserRoles(user) {
  if (!user || typeof user !== 'object') return []
  const roles = new Set()
  const primary = getUserRole(user)
  if (primary) roles.add(primary)
  if (Array.isArray(user.roles)) {
    for (const r of user.roles) {
      if (typeof r === 'string' && r.trim()) {
        roles.add(r.toLowerCase().trim())
      } else if (r && typeof r.name === 'string' && r.name.trim()) {
        roles.add(r.name.toLowerCase().trim())
      }
    }
  }
  return Array.from(roles)
}

export function getServerPermissions(user) {
  if (!user || typeof user !== 'object') return []
  const perms = []
  if (Array.isArray(user.permissions)) perms.push(...user.permissions)
  if (Array.isArray(user.capabilities)) perms.push(...user.capabilities)
  return perms
    .map((p) => (typeof p === 'string' ? p : p?.name))
    .filter((p) => typeof p === 'string' && p.trim().length > 0)
    .map((p) => p.toLowerCase().trim())
}

/**
 * Vérifie uniquement les attributs de rôle technique renvoyés par le serveur.
 * Ne dépend d'aucun champ manipulable côté client (email, téléphone, saisie formulaire ou localStorage).
 */
export function hasTechnicalDevRole(user) {
  if (!user || typeof user !== 'object') return false
  if (user.is_dev === true || user.is_developer === true) return true
  const roles = getUserRoles(user)
  if (roles.some((r) => TECHNICAL_DEV_ROLES.has(r))) return true
  const perms = getServerPermissions(user)
  return perms.includes('dev.console') || perms.includes('dev:access') || perms.includes(CAPABILITIES.PORTAL_DEV)
}

export function isPrivilegedUser(user) {
  if (!user || typeof user !== 'object') return false
  if (hasTechnicalDevRole(user)) return true
  return getUserRoles(user).some((role) => PRIVILEGED_ROLES.has(role))
}

export function hasAnyRole(user, allowedRoles = []) {
  if (!user || !Array.isArray(allowedRoles) || allowedRoles.length === 0) return false
  const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase().trim())
  const userRoles = getUserRoles(user)
  if (userRoles.some((r) => normalizedAllowed.includes(r))) {
    return true
  }
  if (normalizedAllowed.some((r) => TECHNICAL_DEV_ROLES.has(r)) && hasTechnicalDevRole(user)) {
    return true
  }
  return false
}

export function hasCapability(user, capability) {
  if (!user || !capability) return false
  const normalized = String(capability).toLowerCase().trim()

  // Accès console dev réservé au rôle technique explicite renvoyé par le serveur
  if (normalized === CAPABILITIES.PORTAL_DEV || normalized.startsWith('dev:')) {
    return hasTechnicalDevRole(user)
  }

  const serverPerms = getServerPermissions(user)
  if (serverPerms.includes(normalized)) return true

  const roles = getUserRoles(user)
  return roles.some((role) => (ROLE_CAPABILITIES[role] || []).includes(normalized))
}

export function getDefaultRouteForUser(user) {
  if (!user) return '/login'
  if (hasTechnicalDevRole(user)) return '/dev'

  const role = getUserRole(user)
  switch (role) {
    case ROLES.ADMIN:
      return '/go'
    case ROLES.MODERATOR:
      return '/moderation'
    case ROLES.SUPPORT:
      return '/service-client'
    case ROLES.FINANCE:
      return '/direction-financiere'
    case ROLES.WHOLESALER:
      return '/grossiste'
    case ROLES.BLOG_EDITOR:
    case 'editor':
      return '/redaction'
    case ROLES.ARTISAN:
      return '/artisan-dashboard'
    default:
      return '/dashboard'
  }
}
