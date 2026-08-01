import { Card, CardContent } from '@/components/ui/card'
import { Search, UserCheck, CheckCircle, ArrowRight } from 'lucide-react'

export default function HowItWorks() {
  const steps = [
    {
      icon: Search,
      title: "Choisissez votre service",
      description: "Sélectionnez le type d'intervention dont vous avez besoin parmi nos catégories de services",
      color: "from-blue-100 to-blue-200 text-blue-600 shadow-blue-500/20"
    },
    {
      icon: UserCheck,
      title: "Artisan dispatché",
      description: "Un artisan vérifié et qualifié est automatiquement assigné et se rend chez vous",
      color: "from-orange-100 to-orange-200 text-orange-600 shadow-orange-500/20"
    },
    {
      icon: CheckCircle,
      title: "Problème résolu",
      description: "L'artisan effectue la réparation à prix fixe. Paiement sécurisé après satisfaction",
      color: "from-green-100 to-green-200 text-green-600 shadow-green-500/20"
    }
  ]

  return (
    <section id="how-it-works" className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-gray-50 w-full">
      <div className="w-full max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-secondary to-primary bg-clip-text text-transparent mb-6">
            Comment ça marche ?
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            En 3 étapes simples, trouvez et réservez un artisan professionnel
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative group">
              <Card className="border-2 border-gray-100 hover:border-primary/50 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/10 bg-white/50 backdrop-blur-sm">
                <CardContent className="pt-8 pb-6">
                  <div className={`w-20 h-20 bg-gradient-to-br ${step.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <step.icon className="w-10 h-10" />
                  </div>
                  <div className="absolute top-6 right-6 w-10 h-10 bg-gradient-to-br from-primary to-orange-600 text-white rounded-full flex items-center justify-center font-bold text-lg shadow-lg shadow-orange-500/30">
                    {index + 1}
                  </div>
                  <h3 className="text-2xl font-bold text-secondary mb-4 group-hover:text-primary transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed text-base">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
