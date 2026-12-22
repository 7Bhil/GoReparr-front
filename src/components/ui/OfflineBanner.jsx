import { useState, useEffect } from 'react'
import { WifiOff, Wifi } from 'lucide-react'

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [showRestored, setShowRestored] = useState(false)

  useEffect(() => {
    let timer
    const handleOffline = () => {
      if (timer) clearTimeout(timer)
      setIsOffline(true)
      setShowRestored(false)
    }

    const handleOnline = () => {
      setIsOffline(false)
      setShowRestored(true)
      timer = setTimeout(() => {
        setShowRestored(false)
      }, 4000)
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      if (timer) clearTimeout(timer)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  if (!isOffline && !showRestored) return null

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] px-4 w-full max-w-md pointer-events-none select-none">
      {isOffline ? (
        <div className="bg-[#082544] border border-[#FD6D00]/50 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center justify-center gap-2.5 text-xs font-semibold">
          <WifiOff className="w-4 h-4 text-[#FD6D00] shrink-0" />
          <span>Mode hors-ligne : vos données locales restent accessibles.</span>
        </div>
      ) : (
        <div className="bg-emerald-950 border border-emerald-500/40 text-emerald-200 px-4 py-2.5 rounded-2xl shadow-xl flex items-center justify-center gap-2.5 text-xs font-semibold">
          <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Connexion internet rétablie !</span>
        </div>
      )}
    </div>
  )
}
