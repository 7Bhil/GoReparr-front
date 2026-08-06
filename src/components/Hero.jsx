import { Button } from '@/components/ui/button'
import { ArrowRight, Shield, Clock, Star, CheckCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import siteConfig from '@/config/siteConfig'

export default function Hero() {
  return (
    <section className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-white via-orange-50/30 to-white w-full relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-orange-100/20 via-transparent to-blue-100/20"></div>
      <div className="absolute top-20 right-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-10 left-10 w-96 h-96 bg-secondary/5 rounded-full blur-3xl"></div>
      
      <div className="w-full max-w-7xl mx-auto relative">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-10">
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold bg-gradient-to-r from-secondary via-secondary to-primary bg-clip-text text-transparent leading-tight">
              {siteConfig.company.slogan}
            </h1>
            
            <p className="text-xl text-gray-600 leading-relaxed max-w-xl">
              Plomberie, électricité, climatisation et plus encore. Des artisans professionnels vérifiés, 
              à prix fixes, directement chez vous.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/signup">
                <Button size="lg" className="w-full sm:w-auto bg-gradient-to-r from-primary to-orange-600 hover:from-orange-600 hover:to-primary text-white text-lg px-10 py-6 shadow-xl shadow-orange-500/30 hover:shadow-2xl hover:shadow-orange-500/40 transition-all duration-300 hover:scale-105">
                  Commander un artisan
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="lg" variant="outline" className="w-full sm:w-auto border-2 border-secondary text-secondary hover:bg-secondary hover:text-white text-lg px-10 py-6 transition-all duration-300 hover:scale-105">
                  Voir les services
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap gap-10 pt-6">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-green-100 to-green-200 p-3 rounded-2xl shadow-lg shadow-green-500/20">
                  <Shield className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="font-bold text-secondary text-lg">Artisans vérifiés</p>
                  <p className="text-sm text-gray-500 font-medium">100% certifiés</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-blue-100 to-blue-200 p-3 rounded-2xl shadow-lg shadow-blue-500/20">
                  <Clock className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-secondary text-lg">Intervention rapide</p>
                  <p className="text-sm text-gray-500 font-medium">En moins de 2h</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-yellow-100 to-yellow-200 p-3 rounded-2xl shadow-lg shadow-yellow-500/20">
                  <Star className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="font-bold text-secondary text-lg">Note moyenne</p>
                  <p className="text-sm text-gray-500 font-medium">{siteConfig.stats.noteMoyenne} étoiles</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/30 to-secondary/30 rounded-3xl blur-3xl animate-pulse"></div>
            <div className="relative bg-white rounded-3xl shadow-2xl p-8 border border-gray-100/50 backdrop-blur-xl">
              <div className="space-y-6">
                <div className="flex items-center gap-4 pb-6 border-b border-gray-100">
                  <div className="w-14 h-14 bg-gradient-to-br from-primary to-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                    <span className="text-white font-bold text-2xl">K</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-secondary text-lg">Kofi A.</p>
                    <p className="text-sm text-gray-500">Plombier • Cotonou</p>
                  </div>
                  <div className="flex items-center gap-1 bg-gradient-to-r from-yellow-100 to-yellow-200 px-3 py-1.5 rounded-xl shadow-md">
                    <Star className="w-4 h-4 text-yellow-600 fill-yellow-600" />
                    <span className="text-sm font-bold text-yellow-700">4.9</span>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-600 font-medium">Réparation fuite</span>
                    <span className="font-bold text-secondary text-lg">15.000 FCFA</span>
                  </div>
                  <div className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-600 font-medium">Déplacement</span>
                    <span className="font-bold text-green-600 text-lg flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      Gratuit
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm p-3 bg-gray-50 rounded-xl">
                    <span className="text-gray-600 font-medium">Garantie</span>
                    <span className="font-bold text-secondary text-lg">30 jours</span>
                  </div>
                </div>

                <Link to="/signup">
                  <Button className="w-full bg-gradient-to-r from-secondary to-blue-700 hover:from-blue-700 hover:to-secondary text-white py-4 shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/40 transition-all duration-300 hover:scale-105">
                    Réserver maintenant
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
