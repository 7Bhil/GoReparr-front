import { useState, useRef, useEffect } from 'react'
import { Wrench, ShieldCheck } from 'lucide-react'
import logoImg from '@/assets/logo sans bg.png'

/**
 * OptimizedImage Component
 * - Provides instant ultra-legible text fallback ("Bienvenue sur GoRéparr") while image loads.
 * - Supports priority loading for above-the-fold hero images.
 * - Saves network bandwidth with lazy loading for standard images.
 * - Graceful fallback on network errors.
 */
export default function OptimizedImage({
  src,
  alt = 'GoRéparr Image',
  className = '',
  fallbackTitle = 'Bienvenue sur GoRéparr',
  fallbackSubtitle = 'Le 1er réseau de dépannage & artisans certifiés au Bénin',
  showLogoFallback = true,
  priority = false,
  ...props
}) {
  const imgRef = useRef(null)
  const [isLoaded, setIsLoaded] = useState(() => {
    // If image is already cached in browser memory, display immediately without flashing fallback
    if (typeof window !== 'undefined' && src) {
      const probe = new Image()
      probe.src = src
      return Boolean(probe.complete && probe.naturalWidth > 0)
    }
    return false
  })
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true)
    }
  }, [src])

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
      {/* Instant Text-based High Contrast Fallback Banner (Visible only while image loads or if error occurs) */}
      {(!isLoaded || hasError) && (
        <div className="absolute inset-0 z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 flex flex-col items-center justify-center text-center space-y-3 select-none">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-orange-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Logo Badge */}
          {showLogoFallback && (
            <div className="relative z-10 w-14 h-14 rounded-2xl bg-slate-900/90 border border-slate-700/80 p-2 flex items-center justify-center shadow-xl shadow-orange-500/10">
              <img src={logoImg} alt="GoRéparr Logo" className="w-10 h-10 object-contain" />
            </div>
          )}

          {/* High Contrast Legible Headline */}
          <div className="relative z-10 space-y-1 max-w-sm">
            <h3 className="text-xl font-extrabold text-white tracking-tight leading-snug drop-shadow-lg">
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
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding={priority ? 'sync' : 'async'}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`
            w-full h-full object-cover transition-opacity ${priority ? 'duration-200' : 'duration-500'} ease-out
            ${isLoaded ? 'opacity-100' : 'opacity-0'}
          `}
          {...props}
        />
      )}
    </div>
  )
}
