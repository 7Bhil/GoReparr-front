import { useState, useEffect } from 'react'
import { WifiOff, Wifi, ShieldCheck } from 'lucide-react'

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [showRestored, setShowRestored] = useState(false)

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true)
      setShowRestored(false)
    }

    const handleOnline = () => {
      setIsOffline(false)
      setShowRestored(true)
      const timer = setTimeout(() => {
        setShowRestored(false)
      }, 4000)
      return () => clearTimeout(timer)
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  if (!isOffline && !showRestored) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] animate-in slide-in-from-top duration-300 pointer-events-none select-none">
      {isOffline ? (
        <div className="bg-slate-900/95 border-b border-amber-500/40 text-amber-300 px-4 py-2.5 shadow-xl backdrop-blur-md flex items-center justify-center gap-3 text-xs font-semibold">
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
          <span>Mode Hors-Ligne : Vous êtes déconnecté d'internet. Vos données locales restent accessibles.</span>
        </div>
      ) : (
        <div className="bg-emerald-950/95 border-b border-emerald-500/40 text-emerald-300 px-4 py-2.5 shadow-xl backdrop-blur-md flex items-center justify-center gap-3 text-xs font-semibold">
          <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Connexion internet rétablie ! GoRéparr est de nouveau synchronisé.</span>
        </div>
      )}
    </div>
  )
}
