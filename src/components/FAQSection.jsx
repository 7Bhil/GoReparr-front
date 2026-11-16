import { useState } from 'react'
import { ChevronDown, HelpCircle, ShieldCheck, MapPin, CreditCard, Clock } from 'lucide-react'

const FAQ_ITEMS = [
  {
    question: "Comment trouver et réserver un artisan qualifié sur GoRéparr au Bénin ?",
    answer: "Sur GoRéparr, sélectionnez simplement votre besoin (plomberie, électricité, climatisation, mécanique, etc.), précisez votre quartier ou ville (Cotonou, Calavi, Porto-Novo, Parakou...) et choisissez le créneau d'intervention souhaité. Nous vous mettons en relation avec un artisan certifié et disponible en moins de 15 minutes.",
    icon: Clock
  },
  {
    question: "Quelles sont les villes et communes couvertes au Bénin ?",
    answer: "GoRéparr couvre activement le Grand Cotonou (Haie Vive, Cadjèhoun, Akpakpa, Fidjrossè, Menontin...), Abomey-Calavi (Godomey, Arconville, Zogbadjè...), Porto-Novo, Sèmè-Kpodji, Ouidah ainsi que Parakou.",
    icon: MapPin
  },
  {
    question: "Comment sont vérifiés et certifiés les artisans partenaires ?",
    answer: "Chaque artisan inscrit sur GoRéparr passe par un processus strict de vérification d'identité (pièce CNI/CIP vérifiée auprès de l'ANIP, numéro IFU fiscal, diplômes et attestations professionnelles, entretien technique). Seuls les profils validés par notre pôle modération peuvent recevoir des missions.",
    icon: ShieldCheck
  },
  {
    question: "Quels sont les moyens de paiement acceptés pour le dépannage ?",
    answer: "Vous pouvez régler vos prestations en toute sécurité via Mobile Money (MTN MoMo, Moov Money Flooz, Celtiis Cash) ou par carte bancaire. Les fonds ne sont versés à l'artisan qu'une fois les travaux terminés et validés par vos soins.",
    icon: CreditCard
  },
  {
    question: "Quels sont les tarifs des interventions à domicile ?",
    answer: "Nos tarifs sont clairs, transparents et encadrés. Avant toute intervention, vous recevez une estimation détaillée sans mauvaise surprise. Le diagnostic de départ est fixé à tarif accessible et garanti sans frais cachés.",
    icon: HelpCircle
  }
]

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState(0)

  const toggle = (idx) => {
    setOpenIndex(openIndex === idx ? -1 : idx)
  }

  // Schema.org FAQPage pour Google Rich Snippets
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": FAQ_ITEMS.map(item => ({
      "@type": "Question",
      "name": item.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.answer
      }
    }))
  }

  return (
    <section className="py-20 bg-slate-50 border-t border-slate-200/80 relative" id="faq">
      {/* Données structurées invisibles pour les robots Google */}
      <script type="application/ld+json">
        {JSON.stringify(faqSchema)}
      </script>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-100 text-[#FD6D00] text-xs font-bold tracking-wide uppercase mb-3">
            <HelpCircle className="w-3.5 h-3.5" />
            Questions Fréquentes
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0E3864] font-heading tracking-tight">
            Tout savoir sur le dépannage à domicile avec GoRéparr
          </h2>
          <p className="mt-4 text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
            Trouvez rapidement des réponses claires sur le fonctionnement de la plateforme, la certification des artisans et les interventions au Bénin.
          </p>
        </div>

        <div className="space-y-4">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx
            const Icon = item.icon
            return (
              <div
                key={idx}
                className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen ? 'border-[#FD6D00]/50 shadow-md shadow-[#FD6D00]/5' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isOpen ? 'bg-[#FD6D00] text-white' : 'bg-slate-100 text-[#0E3864]'
                    }`}>
                      <Icon className="w-4 h-4 stroke-[2]" />
                    </div>
                    <span className="font-bold text-base sm:text-lg text-[#0E3864] font-heading">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180 text-[#FD6D00]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-6 pt-1 text-slate-600 text-sm sm:text-base leading-relaxed border-t border-slate-100">
                    <p className="pl-12">{item.answer}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
