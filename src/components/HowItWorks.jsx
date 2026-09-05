import { 
  ShieldCheck, 
  Zap, 
  Tag, 
  Lock, 
  Award 
} from 'lucide-react'

export default function HowItWorks() {
  const steps = [
    { num: 1, title: 'Choisissez un service', desc: 'Sélectionnez le service dont vous avez besoin.' },
    { num: 2, title: 'Indiquez votre position', desc: 'Nous localisons votre position pour vous.' },
    { num: 3, title: 'Un professionnel est envoyé', desc: 'Nous trouvons le meilleur professionnel disponible.' },
    { num: 4, title: 'Intervention', desc: 'Le professionnel intervient rapidement chez vous.' },
    { num: 5, title: 'Paiement sécurisé', desc: 'Payez en espèces ou par Mobile Money.' }
  ]

  const trustBadges = [
    { icon: ShieldCheck, text: 'Professionnels vérifiés' },
    { icon: Zap, text: 'Intervention rapide' },
    { icon: Tag, text: 'Prix transparents' },
    { icon: Lock, text: 'Paiement sécurisé' },
    { icon: Award, text: 'Satisfaction garantie' }
  ]

  return (
    <div className="space-y-0 text-left">
      {/* How It Works Section */}
      <section className="py-10 sm:py-12 bg-[#0F172A] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Comment ça marche ?
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              Un processus simple en 5 étapes pour résoudre tous vos soucis du quotidien
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 relative">
            {/* Connecting line on desktop */}
            <div className="hidden md:block absolute top-6 left-10 right-10 h-0.5 bg-slate-800 z-0" />

            {steps.map((step) => (
              <div key={step.num} className="relative z-10 flex flex-col items-center text-center group">
                <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-orange-500 text-orange-400 font-extrabold text-base flex items-center justify-center mb-4 shadow-lg shadow-orange-500/10 group-hover:bg-orange-500 group-hover:text-white transition-all">
                  {step.num}
                </div>
                <h3 className="font-bold text-white text-sm mb-1">{step.title}</h3>
                <p className="text-xs text-slate-400 max-w-xs leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Trust Badges Banner */}
      <section className="py-4 bg-slate-100 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-around gap-4 text-xs font-bold text-slate-700">
            {trustBadges.map((badge, idx) => {
              const Icon = badge.icon
              return (
                <div key={idx} className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-600">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span>{badge.text}</span>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
