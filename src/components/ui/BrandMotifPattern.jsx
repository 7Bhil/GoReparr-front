import React from 'react'

const MOTIF_SOURCES = {
  white: '/motifs/motif-white.webp',
  navy: '/motifs/motif-navy.webp',
  orange: '/motifs/motif-orange.webp',
  black: '/motifs/motif-black.webp',
}

const MASK_STYLES = {
  none: undefined,
  radial: 'radial-gradient(ellipse 85% 80% at 50% 45%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
  'edge-right': 'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,1) 100%)',
  'edge-left': 'linear-gradient(270deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,1) 100%)',
  'edge-bottom': 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,1) 100%)',
  diagonal: 'linear-gradient(135deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0) 100%)',
}

/**
 * Architectural brand motif layer using GoRéparr's official geometric patterns.
 * Purely decorative (aria-hidden), zero layout shift, GPU-composited.
 */
export default function BrandMotifPattern({
  variant = 'white',
  opacity = 0.08,
  size = '520px',
  mask = 'none',
  className = '',
  style = {},
}) {
  const src = MOTIF_SOURCES[variant] || MOTIF_SOURCES.white
  const maskImage = MASK_STYLES[mask]

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 ${className}`}
      style={{
        backgroundImage: `url(${src})`,
        backgroundRepeat: 'repeat',
        backgroundSize: size,
        backgroundPosition: 'center',
        opacity,
        ...(maskImage ? { WebkitMaskImage: maskImage, maskImage } : {}),
        ...style,
      }}
    />
  )
}
