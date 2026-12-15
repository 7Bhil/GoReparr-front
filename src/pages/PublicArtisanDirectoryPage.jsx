import { useEffect } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/ui/SEOHead'
import ArtisanDirectory from '@/components/dashboard/ArtisanDirectory'

export default function PublicArtisanDirectoryPage() {
  useEffect(() => {
    document.title = 'Annuaire des Artisans Certifiés au Bénin | GoRéparr'
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <SEOHead
        title="Annuaire des Artisans Certifiés au Bénin | GoRéparr"
        description="Explorez l'annuaire public des artisans GoRéparr dans les 77 communes du Bénin : filtrez par métier, commune et note client."
        canonical="https://goreparr.com/annuaire"
      />
      <Header />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <ArtisanDirectory />
      </main>
      <Footer />
    </div>
  )
}
