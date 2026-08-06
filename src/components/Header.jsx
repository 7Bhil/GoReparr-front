import { Button } from '@/components/ui/button'
import { Wrench, Phone, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import siteConfig from '@/config/siteConfig'

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-md border-b border-gray-200/50 z-50 shadow-sm">
      <div className="w-full px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-primary to-orange-600 p-3 rounded-xl shadow-lg shadow-orange-500/20">
              <Wrench className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent">
              {siteConfig.company.name}
            </span>
          </div>
          
          <nav className="hidden md:flex items-center gap-10">
            <a href={siteConfig.nav.services} className="text-gray-700 hover:text-primary font-medium transition-all duration-300 hover:scale-105">
              Services
            </a>
            <a href={siteConfig.nav.howItWorks} className="text-gray-700 hover:text-primary font-medium transition-all duration-300 hover:scale-105">
              Comment ça marche
            </a>
            <a href={siteConfig.nav.whyUs} className="text-gray-700 hover:text-primary font-medium transition-all duration-300 hover:scale-105">
              Pourquoi nous
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <Button variant="ghost" className="hidden md:flex items-center gap-2 text-gray-700 hover:text-primary hover:bg-orange-50 transition-all duration-300">
              <Phone className="w-4 h-4" />
              {siteConfig.contact.phone}
            </Button>
            <Link to="/signup">
              <Button className="bg-gradient-to-r from-primary to-orange-600 hover:from-orange-600 hover:to-primary text-white shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 transition-all duration-300 hover:scale-105">
                Se connecter
              </Button>
            </Link>
            <button
              className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>
      
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 px-4 py-4 space-y-4">
          <a href={siteConfig.nav.services} className="block text-gray-700 hover:text-primary font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
            Services
          </a>
          <a href={siteConfig.nav.howItWorks} className="block text-gray-700 hover:text-primary font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
            Comment ça marche
          </a>
          <a href={siteConfig.nav.whyUs} className="block text-gray-700 hover:text-primary font-medium py-2" onClick={() => setMobileMenuOpen(false)}>
            Pourquoi nous
          </a>
          <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>
            <Button className="w-full bg-gradient-to-r from-primary to-orange-600 text-white">
              Se connecter
            </Button>
          </Link>
        </div>
      )}
    </header>
  )
}
