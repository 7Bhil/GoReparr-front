import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Zap, 
  Droplets, 
  Snowflake, 
  Hammer, 
  Palette, 
  Wrench,
  Fan,
  Lock
} from 'lucide-react'
import siteConfig from '@/config/siteConfig'

export default function Services() {
  const services = [
    {
      icon: Zap,
      name: "Électricité",
      description: "Installation, réparation, maintenance",
      color: "from-yellow-100 to-yellow-200 text-yellow-600 shadow-yellow-500/20"
    },
    {
      icon: Droplets,
      name: "Plomberie",
      description: "Fuites, installations, débouchage",
      color: "from-blue-100 to-blue-200 text-blue-600 shadow-blue-500/20"
    },
    {
      icon: Snowflake,
      name: "Climatisation",
      description: "Installation, entretien, recharge",
      color: "from-cyan-100 to-cyan-200 text-cyan-600 shadow-cyan-500/20"
    },
    {
      icon: Fan,
      name: "Froid industriel",
      description: "Réfrigération, congélation",
      color: "from-indigo-100 to-indigo-200 text-indigo-600 shadow-indigo-500/20"
    },
    {
      icon: Hammer,
      name: "Menuiserie",
      description: "Fabrication, réparation, installation",
      color: "from-amber-100 to-amber-200 text-amber-600 shadow-amber-500/20"
    },
    {
      icon: Palette,
      name: "Peinture",
      description: "Intérieur, extérieur, décoration",
      color: "from-pink-100 to-pink-200 text-pink-600 shadow-pink-500/20"
    },
    {
      icon: Wrench,
      name: "Serrurerie",
      description: "Installation, réparation, sécurité",
      color: "from-gray-100 to-gray-200 text-gray-600 shadow-gray-500/20"
    },
    {
      icon: Lock,
      name: "Sécurité",
      description: "Alarmes, caméras, contrôle d'accès",
      color: "from-red-100 to-red-200 text-red-600 shadow-red-500/20"
    }
  ]

  return (
    <section id="services" className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-gray-50 to-white w-full">
      <div className="w-full max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent mb-6">
            Nos services
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Tous les services dont vous avez besoin pour votre maison et votre entreprise
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, index) => (
            <Card 
              key={index} 
              className="border-2 border-gray-100 hover:border-primary/50 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/10 bg-white/50 backdrop-blur-sm group cursor-pointer"
            >
              <CardHeader>
                <div className={`w-16 h-16 bg-gradient-to-br ${service.color} rounded-2xl flex items-center justify-center mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <service.icon className="w-8 h-8" />
                </div>
                <CardTitle className="text-xl font-bold text-secondary group-hover:text-primary transition-colors">
                  {service.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-base leading-relaxed">
                  {service.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-16">
          <p className="text-gray-600 mb-6 text-lg font-medium">Vous ne trouvez pas votre service ?</p>
          <a href={siteConfig.nav.contact} className="bg-gradient-to-r from-primary to-orange-600 hover:from-orange-600 hover:to-primary text-white px-8 py-4 rounded-xl font-semibold shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 transition-all duration-300 hover:scale-105 inline-block">
            Contactez-nous →
          </a>
        </div>
      </div>
    </section>
  )
}
