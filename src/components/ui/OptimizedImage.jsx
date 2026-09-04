import { useState } from 'react'
import { Wrench, ShieldCheck, Sparkles } from 'lucide-react'
import logoImg from '@/assets/logo sans bg.png'

/**
 * OptimizedImage Component
 * - Provides instant ultra-legible text fallback ("Bienvenue sur GoRéparr") while image loads.
 * - Saves network bandwidth with lazy loading & lower payload sizes.
 * - Graceful fallback on network errors.
 */
export default function OptimizedImage({
  src,
  alt = 'GoRéparr Image',
  className = '',
  fallbackTitle = 'Bienvenue sur GoRéparr',
  fallbackSubtitle = 'Le 1er réseau de dépannage & artisans certifiés au Bénin',
  showLogoFallback = true,
  alwaysShowOverlay = false,
  ...props
}) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
      {/* 1. High Contrast Legible Banner Overlay (Always visible if alwaysShowOverlay=true or until image loads) */}
      {(!isLoaded || hasError || alwaysShowOverlay) && (
        <div className={`absolute inset-0 z-10 p-6 flex flex-col items-center justify-center text-center space-y-3 select-none transition-opacity duration-500 ${
          alwaysShowOverlay && isLoaded ? 'bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-slate-950/80' : 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950'
        }`}>
          {/* Subtle Ambient Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-orange-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Logo Badge */}
          {showLogoFallback && (
            <div className="relative z-10 w-14 h-14 rounded-2xl bg-slate-900/90 border border-slate-700/80 p-2 flex items-center justify-center shadow-xl shadow-orange-500/10 backdrop-blur-md">
              <img src={logoImg} alt="GoRéparr Logo" className="w-10 h-10 object-contain" />
            </div>
          )}

          {/* High Contrast Legible Headline */}
          <div className="relative z-10 space-y-1.5 max-w-sm">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
              <Sparkles className="w-3 h-3" />
              <span>GoRéparr Bénin</span>
            </div>
            <h3 className="text-2xl font-black text-white tracking-tight leading-snug drop-shadow-lg">
              {fallbackTitle}
            </h3>
            <p className="text-xs text-slate-200 font-medium leading-relaxed drop-shadow-md">
              {fallbackSubtitle}
            </p>
          </div>

          {/* Trust Badge Indicator */}
          {!hasError && (
            <div className="relative z-10 pt-1 flex items-center gap-2 text-[10px] text-emerald-400 font-bold bg-slate-900/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-emerald-500/30 shadow-md">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Artisans & Services 100% Certifiés</span>
            </div>
          )}
        </div>
      )}

      {/* 2. Optimized Image Element with Smooth Fade-In */}
      {!hasError && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`
            w-full h-full object-cover transition-opacity duration-700 ease-in-out
            ${isLoaded ? 'opacity-100' : 'opacity-0'}
          `}
          {...props}
        />
      )}
    </div>
  )
}
