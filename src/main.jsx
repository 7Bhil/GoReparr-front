import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App.jsx'

// Register Progressive Web App (PWA) Service Worker strictly in production or when explicitly enabled
if ('serviceWorker' in navigator && (import.meta.env.PROD || import.meta.env.VITE_ENABLE_SW === 'true')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => {
        console.log('[GoRéparr PWA] Service Worker inscrit avec succès:', reg.scope)
      })
      .catch((err) => {
        console.warn('[GoRéparr PWA] Échec enregistrement Service Worker:', err)
      })
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
)
