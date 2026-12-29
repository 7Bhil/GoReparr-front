import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.jsx'
import AppErrorBoundary from '@/components/ui/AppErrorBoundary'
import { registerServiceWorker } from './services/pwa'

// Après un nouveau déploiement, un chunk lazy peut manquer dans l'ancien bundle :
// on recharge une seule fois la page au lieu de laisser un écran blanc.
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    try {
      const key = 'goreparr_chunk_reload_at'
      const last = Number(sessionStorage.getItem(key) || 0)
      if (Date.now() - last > 10000) {
        sessionStorage.setItem(key, String(Date.now()))
        window.location.reload()
      }
    } catch {
      window.location.reload()
    }
  })
}

// Enregistrement du Service Worker uniquement en production ou si VITE_ENABLE_SW=true
registerServiceWorker()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </HelmetProvider>
  </StrictMode>,
)
