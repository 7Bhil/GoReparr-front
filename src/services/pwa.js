/**
 * Gestion contrôlée de l'enregistrement du Service Worker PWA.
 * Enregistré uniquement en production ou sur activation explicite (VITE_ENABLE_SW=true).
 */

export function shouldRegisterServiceWorker(env = import.meta.env) {
  if (!env) return false
  return Boolean(env.PROD) || String(env.VITE_ENABLE_SW).toLowerCase() === 'true'
}

export function registerServiceWorker({
  env = import.meta.env,
  nav = typeof navigator !== 'undefined' ? navigator : null,
  win = typeof window !== 'undefined' ? window : null
} = {}) {
  if (!nav || !('serviceWorker' in nav) || !win) {
    return false
  }

  if (!shouldRegisterServiceWorker(env)) {
    return false
  }

  win.addEventListener('load', () => {
    nav.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('[GoRéparr PWA] Service Worker inscrit avec succès:', reg.scope)
      })
      .catch((err) => {
        console.warn('[GoRéparr PWA] Échec enregistrement Service Worker:', err)
      })
  })

  return true
}
