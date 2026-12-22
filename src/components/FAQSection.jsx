import { useState } from 'react'
import { Plus, Minus, Phone, MessageCircle } from 'lucide-react'
import { siteConfig } from '@/config/siteConfig'

const FAQ_ITEMS = [
  {
    question: 'Comment trouver et réserver un artisan qualifié sur GoRéparr au Bénin ?',
    answer:
      "Sélectionnez simplement votre besoin (plomberie, électricité, climatisation, mécanique, etc.), précisez votre quartier ou ville (Cotonou, Calavi, Porto-Novo, Parakou...) et choisissez le créneau souhaité. Nous vous mettons en relation avec un artisan certifié en moins de 30 minutes.",
  },
  {
    question: 'Quelles sont les villes et communes couvertes au Bénin ?',
    answer:
      'GoRéparr couvre activement le Grand Cotonou (Haie Vive, Cadjèhoun, Akpakpa, Fidjrossè, Mènontin...), Abomey-Calavi (Godomey, Arconville, Zogbadjè...), Porto-Novo, Sèmè-Kpodji, Ouidah ainsi que Parakou.',
  },
  {
    question: 'Comment sont vérifiés et certifiés les artisans partenaires ?',
    answer:
      "Chaque artisan inscrit sur GoRéparr passe par une vérification stricte d'identité (CNI/CIP contrôlée auprès de l'ANIP, numéro IFU, justificatifs de qualification et entretien technique). Seuls les profils validés peuvent recevoir des interventions.",
  },
  {
    question: 'Quels sont les moyens de paiement acceptés pour le dépannage ?',
    answer:
      'Vous pouvez régler par Mobile Money (MTN MoMo, Moov Money Flooz, Celtiis Cash), par carte bancaire ou en espèces. Chaque transaction en ligne est vérifiée côté serveur et génère une facture PDF.',
  },
  {
    question: 'Quels sont les tarifs des interventions à domicile ?',
    answer:
      'Nos grilles tarifaires officielles en FCFA sont affichées avant toute réservation. Aucun frais caché : vous validez le montant avant le début des travaux.',
  },
]

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState(0)

  const phoneDisplay = siteConfig.contact?.phone || '+229 01 43 45 17 50'
  const phoneRaw = siteConfig.contact?.rawPhone || '+2290143451750'
  const whatsappDigits = phoneRaw.replace(/\D/g, '')

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }

  return (
    <section
      id="faq"
      className="bg-[#F3F6FA] lg:min-h-[calc(100svh-74px)] flex flex-col justify-center py-16 sm:py-20 lg:py-24 font-sans"
    >
      <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Sticky Left Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-6">
            <div className="space-y-3">
              <h2 className="text-3xl sm:text-4xl font-black text-[#0E3864] leading-[1.08] tracking-[-0.03em] font-heading">
                Questions fréquentes
              </h2>
              <p className="text-sm text-[#3D526B] leading-relaxed font-medium">
                Besoin d&apos;aide immédiate ? Notre support béninois vous répond 7j/7.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <a
                href={`tel:${phoneRaw}`}
                className="group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0E3864] hover:bg-[#082544] text-white font-extrabold text-xs transition-colors font-heading tabular-nums"
              >
                <Phone className="w-4 h-4 text-[#FD6D00] gp-anim-phone" />
                <span>Appeler le {phoneDisplay}</span>
              </a>
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#EBF0F6] border border-[#D6E0EB] text-[#0E3864] font-extrabold text-xs transition-colors font-heading"
              >
                <MessageCircle className="w-4 h-4 text-[#FD6D00]" />
                <span>Écrire sur WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Right Minimalist Hairline Accordion */}
          <div className="lg:col-span-8 divide-y divide-[#D6E0EB] border-y border-[#D6E0EB]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx
              return (
                <div key={idx} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full text-left flex items-center justify-between gap-4 group"
                  >
                    <span
                      className={`text-base sm:text-lg font-extrabold leading-snug font-heading transition-colors ${
                        isOpen ? 'text-[#FD6D00]' : 'text-[#0E3864] group-hover:text-[#FD6D00]'
                      }`}
                    >
                      {item.question}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                        isOpen
                          ? 'bg-[#FD6D00] text-white rotate-180'
                          : 'bg-white border border-[#D6E0EB] text-[#0E3864] rotate-0'
                      }`}
                    >
                      {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </span>
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100 mt-3.5' : 'grid-rows-[0fr] opacity-0 mt-0'
                    }`}
                    aria-hidden={!isOpen}
                  >
                    <div className="overflow-hidden">
                      <p className="pr-10 text-sm text-[#3D526B] leading-relaxed font-medium">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
