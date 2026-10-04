import { useState, useEffect } from 'react'
import { ArrowUp } from 'lucide-react'

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const toggleVisibility = () => {
      // Show button once user has scrolled past 400px (typically past the hero section)
      if (window.scrollY > 400) {
        setIsVisible(true)
      } else {
        setIsVisible(false)
      }
    }

    window.addEventListener('scroll', toggleVisibility, { passive: true })
    return () => window.removeEventListener('scroll', toggleVisibility)
  }, [])

  const scrollToHero = () => {
    const heroEl = document.getElementById('hero')
    if (heroEl) {
      heroEl.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      })
    }
  }

  if (!isVisible) {
    return null
  }

  return (
    <button
      type="button"
      onClick={scrollToHero}
      aria-label="Retourner en haut de la page"
      className="fixed bottom-20 md:bottom-8 right-5 z-40 p-3 rounded-2xl bg-[#0E3864] hover:bg-[#FD6D00] text-white shadow-xl shadow-[#0E3864]/30 border border-white/20 transition-all duration-300 transform hover:scale-110 active:scale-95 group focus:outline-none focus:ring-2 focus:ring-orange-400"
    >
      <ArrowUp className="w-5 h-5 text-orange-400 group-hover:text-white transition-colors animate-bounce" style={{ animationDuration: '2s' }} />
    </button>
  )
}
