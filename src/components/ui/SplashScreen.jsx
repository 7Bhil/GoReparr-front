import { useState, useEffect } from 'react'
import { Sparkles, ShieldCheck } from 'lucide-react'
import logoImg from '@/assets/logo sans bg.png'

/**
 * Global App Splash Screen
 * - Appears on initial website launch / refresh.
 * - Displays "Bienvenue sur GoRéparr" with high contrast branding while assets load.
 * - Smoothly fades out after mounting.
 */
export default function SplashScreen({ onFinish }) {
  const [fadeOut, setFadeOut] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    // Hide native HTML splash screen if present
    const nativeSplash = document.getElementById('initial-splash-screen')
    if (nativeSplash) {
      nativeSplash.style.display = 'none'
    }

    const timer = setTimeout(() => {
      setFadeOut(true)
    }, 700)

    const hideTimer = setTimeout(() => {
      setHidden(true)
      if (onFinish) onFinish()
    }, 1100)

    return () => {
      clearTimeout(timer)
      clearTimeout(hideTimer)
    }
  }, [onFinish])

  if (hidden) return null

  return (
    <div className={`fixed inset-0 z-[99999] bg-gradient-to-br from-[#051930] via-[#0E3864] to-[#051930] flex flex-col items-center justify-center p-6 text-center select-none transition-opacity duration-500 font-sans ${
      fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
    }`}>
      {/* Subtle Ambient Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-[#FD6D00]/20 rounded-full blur-3xl pointer-events-none" />

      {/* Centered Logo Badge */}
      <div className="relative z-10 w-24 h-24 rounded-3xl bg-[#0E3864]/90 border border-[#FD6D00]/30 p-3 flex items-center justify-center shadow-2xl shadow-[#FD6D00]/20 mb-6 backdrop-blur-md animate-pulse">
        <img src={logoImg} alt="GoRéparr Logo" className="w-16 h-16 object-contain" />
      </div>

      {/* Main High-Contrast Legible Headline */}
      <div className="relative z-10 space-y-2 max-w-md mb-8">
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight drop-shadow-xl font-heading">
          Bienvenue sur Go<span className="text-[#FD6D00]">Réparr</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-200 font-medium leading-relaxed drop-shadow-md">
          Le 1er Réseau de Dépannage & Artisans Certifiés au Bénin
        </p>
      </div>

      {/* Loading Progress Indicator */}
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="w-48 h-1.5 bg-slate-800/80 rounded-full overflow-hidden border border-white/10">
          <div className="h-full bg-gradient-to-r from-[#FD6D00] to-amber-400 rounded-full animate-pulse w-3/4" />
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3.5 py-1 rounded-full border border-emerald-500/20">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Chargement sécurisé de la plateforme...</span>
        </div>
      </div>
    </div>
  )
}
