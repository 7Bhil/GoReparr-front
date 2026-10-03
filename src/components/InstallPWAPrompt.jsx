import { useState, useEffect } from 'react'
import { Download, X, Smartphone, ShieldCheck } from 'lucide-react'
import logoImg from '@/assets/LOGO8.png'


export default function InstallPWAPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showPrompt, setShowPrompt] = useState(false)

  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
      setShowPrompt(false)
      return
    }

    // Detect iOS devices
    const userAgent = window.navigator.userAgent.toLowerCase()
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent)
    setIsIOS(isIosDevice)

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowPrompt(true)
    }

    if (isIosDevice) {
      // Sur iOS, afficher une seule fois discrètement si pas encore fermé
      const dismissed = sessionStorage.getItem('goreparr_ios_pwa_dismissed')
      if (!dismissed) {
        setShowPrompt(true)
      }
    } else {
      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      console.log('[PWA] Utilisateur a accepté l’installation')
    }
    setDeferredPrompt(null)
    setShowPrompt(false)
  }

  // Floating prompt disabled in compliance with GEMINI.md anti-floating widgets rule
  return null
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md bg-slate-900/95 backdrop-blur-md text-white p-4 rounded-2xl shadow-2xl border border-slate-700/80 z-[9990] flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-slate-800 p-1.5 flex items-center justify-center border border-slate-700 shrink-0">
          <img src={logoImg} alt="GoRéparr Logo" className="w-full h-full object-contain" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm text-slate-100">Installer GoRéparr</span>
            <span className="bg-amber-500/20 text-amber-400 text-[10px] px-1.5 py-0.5 rounded font-medium border border-amber-500/30">PWA</span>
          </div>
          <p className="text-xs text-slate-300">
            {isIOS 
              ? "Sur Safari, appuyez sur Partager puis « Sur l'écran d'accueil »."
              : "Accédez à vos réparations directement depuis l'écran d'accueil."}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {!isIOS && (
          <button
            onClick={handleInstallClick}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-xs py-2 px-3 rounded-xl transition-all shadow-md flex items-center gap-1.5 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Installer</span>
          </button>
        )}
        <button
          onClick={() => {
            setShowPrompt(false)
            if (isIOS) sessionStorage.setItem('goreparr_ios_pwa_dismissed', 'true')
          }}
          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          title="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
