import { useState, useEffect } from 'react'
import { HERO_IMAGE_SRC } from '@/components/Hero'

/**
 * Global App Splash Screen
 * - Appears on initial website launch / refresh.
 * - Guarantees that the Hero image and critical assets are fully ready before dismissing.
 * - Prevents the flash of empty content / fallback text on the Home page.
 */
export default function SplashScreen({ onFinish }) {
  const [fadeOut, setFadeOut] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    // 1. Hide raw initial HTML splash screen if present
    // Single splash: the HTML splash (index.html) stays on screen and is faded out here
    const nativeSplash = document.getElementById('initial-splash-screen')
    if (nativeSplash) {
      nativeSplash.style.transition = 'opacity 500ms ease'
    }

    let isCancelled = false
    const startTime = Date.now()
    const minDisplayTime = 750 // Minimal branded presentation time (ms)
    const maxSafetyTimeout = 5000 // Failsafe limit in case of poor/offline connectivity (ms)

    const isHomePage = window.location.pathname === '/' || window.location.pathname === ''

    // 2. Wait for Hero section image to be completely loaded into browser memory
    const waitForHeroImage = new Promise((resolve) => {
      if (!isHomePage || !HERO_IMAGE_SRC) {
        resolve()
        return
      }

      const img = new Image()
      img.src = HERO_IMAGE_SRC

      if (img.complete && img.naturalWidth > 0) {
        resolve()
      } else {
        img.onload = () => resolve()
        img.onerror = () => resolve() // Continue even if remote CDN fails so user isn't stuck
      }
    })

    // 3. Wait for DOM and critical fonts
    const waitForDoc = new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve()
      } else {
        window.addEventListener('load', resolve, { once: true })
      }
    })

    const waitForFonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve()

    // 4. Dismiss sequence
    const triggerDismiss = () => {
      if (isCancelled) return
      setFadeOut(true)
      if (nativeSplash) nativeSplash.style.opacity = '0'
      setTimeout(() => {
        if (!isCancelled) {
          if (nativeSplash) nativeSplash.style.display = 'none'
          setHidden(true)
          if (onFinish) onFinish()
        }
      }, 500)
    }

    // Safety fallback timer
    const safetyTimer = setTimeout(() => {
      triggerDismiss()
    }, maxSafetyTimeout)

    // Wait until hero image + fonts + DOM are ready, while ensuring minimum display time
    Promise.all([waitForHeroImage, waitForDoc, waitForFonts]).then(() => {
      const elapsed = Date.now() - startTime
      const delay = Math.max(0, minDisplayTime - elapsed)
      setTimeout(() => {
        clearTimeout(safetyTimer)
        triggerDismiss()
      }, delay)
    })

    return () => {
      isCancelled = true
      clearTimeout(safetyTimer)
    }
  }, [onFinish])

  // Rendering is handled by the HTML splash in index.html (no second page)
  return null
}
