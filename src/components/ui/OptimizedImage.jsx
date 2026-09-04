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
  ...props
}) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
      {/* 1. Instant Text-based High Contrast Fallback Banner (Visible until image loads or if error occurs) */}
      {(!isLoaded || hasError) && (
        <div className="absolute inset-0 z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 flex flex-col items-center justify-center text-center space-y-3 select-none">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-orange-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Logo or Icon Badge */}
          {showLogoFallback && (
            <div className="relative z-10 w-14 h-14 rounded-2xl bg-slate-800/90 border border-slate-700/80 p-2 flex items-center justify-center shadow-lg shadow-orange-500/10">
              <img src={logoImg} alt="GoRéparr Logo" className="w-10 h-10 object-contain" />
            </div>
          )}

          {/* High Contrast Legible Headline */}
          <div className="relative z-10 space-y-1.5 max-w-sm">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30 text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>GoRéparr Bénin</span>
            </div>
            <h3 className="text-xl font-extrabold text-white tracking-tight leading-snug drop-shadow-md">
              {fallbackTitle}
            </h3>
            <p className="text-xs text-slate-300 font-medium leading-relaxed">
              {fallbackSubtitle}
            </p>
          </div>

          {/* Trust Badge Indicator */}
          {!hasError && (
            <div className="relative z-10 pt-1 flex items-center gap-2 text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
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
