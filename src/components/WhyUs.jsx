import { Card, CardContent } from '@/components/ui/card'
import { DollarSign, ShieldCheck, MapPin, Star, TrendingUp, Users, Clock, Award } from 'lucide-react'
import siteConfig from '@/config/siteConfig'

export default function WhyUs() {
  const features = [
    {
      icon: DollarSign,
      title: "Prix fixes transparents",
      description: "Pas de surprise. Le prix est annoncé avant l'intervention et reste inchangé.",
      color: "from-green-100 to-green-200 text-green-600 shadow-green-500/20"
    },
    {
      icon: ShieldCheck,
      title: "Artisans vérifiés",
      description: "Tous nos artisans sont vérifiés, certifiés et notés par les clients.",
      color: "from-blue-100 to-blue-200 text-blue-600 shadow-blue-500/20"
    },
    {
      icon: MapPin,
      title: "Suivi en temps réel",
      description: "Suivez l'arrivée de votre artisan en temps réel sur la carte.",
      color: "from-orange-100 to-orange-200 text-orange-600 shadow-orange-500/20"
    },
    {
      icon: Star,
      title: "Garantie satisfaction",
      description: "Intervention remboursée si vous n'êtes pas satisfait du résultat.",
      color: "from-yellow-100 to-yellow-200 text-yellow-600 shadow-yellow-500/20"
    }
  ]

  const stats = [
    { value: siteConfig.stats.artisans, label: "Artisans", icon: Users },
    { value: siteConfig.stats.interventions, label: "Interventions", icon: TrendingUp },
    { value: siteConfig.stats.noteMoyenne, label: "Note moyenne", icon: Star },
    { value: siteConfig.stats.disponibilite, label: "Disponibilité", icon: Clock }
  ]

  return (
    <section id="why-us" className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-gray-50 w-full">
      <div className="w-full max-w-7xl mx-auto">
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent mb-4">
            Pourquoi choisir {siteConfig.company.name} ?
          </h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            La plateforme de confiance pour tous vos travaux à domicile
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {features.map((feature, index) => (
            <Card key={index} className="border-2 border-gray-100 hover:border-primary/50 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/10 bg-white/50 backdrop-blur-sm group">
              <CardContent className="pt-8 pb-6">
                <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-secondary mb-3 group-hover:text-primary transition-colors">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-base leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="bg-gradient-to-br from-secondary via-blue-900 to-secondary rounded-3xl p-10 md:p-16 shadow-2xl shadow-secondary/30 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-orange-500/10"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-500/20 rounded-full blur-3xl"></div>
          
          <div className="relative">
            <div className="text-center mb-12">
              <h3 className="text-3xl font-bold text-white mb-4">Nos chiffres clés</h3>
              <p className="text-gray-300 text-lg">La preuve de notre excellence</p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat, index) => (
                <div key={index} className="text-center group">
                  <div className="w-16 h-16 bg-gradient-to-br from-primary to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-orange-500/30 group-hover:scale-110 transition-transform duration-300">
                    <stat.icon className="w-8 h-8 text-white" />
                  </div>
                  <p className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary to-orange-400 bg-clip-text text-transparent mb-2">
                    {stat.value}
                  </p>
                  <p className="text-gray-300 font-medium text-lg">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
