import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  Wallet,
  FileCheck2,
  Headphones,
  MapPin,
  ArrowRight,
  Clock,
} from 'lucide-react'
import BrandMotifPattern from './ui/BrandMotifPattern'

const METRICS = [
  { value: '< 30 min', label: 'Délai moyen de dispatch au Grand Nokoué' },
  { value: '150+', label: 'Prestations encadrées au tarif officiel FCFA' },
  { value: '100 %', label: 'Identité CNI/ANIP et métier vérifiés' },
  { value: '30 jours', label: 'Garantie satisfaction et SAV inclus' },
]

const GUARANTEES = [
  {
    icon: ShieldCheck,
    title: 'Sélection stricte des artisans',
    desc: 'Pièce ANIP/CNI vérifiée, contrôle des qualifications et suivi qualité après chaque intervention.',
  },
  {
    icon: Wallet,
    title: 'Aucun frais caché à domicile',
    desc: 'Vous connaissez le tarif officiel en FCFA avant le déplacement du technicien.',
  },
  {
    icon: FileCheck2,
    title: 'Paiement vérifié et facture PDF',
    desc: 'Chaque règlement Mobile Money est confirmé côté serveur et génère votre justificatif PDF.',
  },
  {
    icon: Headphones,
    title: 'Support béninois 7j/7',
    desc: 'Une équipe locale joignable par téléphone et WhatsApp suit vos missions du début à la fin.',
  },
]

const BENIN_ZONES = [
  {
    city: 'Cotonou',
    eta: '15–25 min',
    districts: ['Haie Vive', 'Cadjèhoun', 'Akpakpa', 'Fidjrossè', 'Mènontin', 'Agla', 'Kouhounou', 'Gbégamey'],
  },
  {
    city: 'Abomey-Calavi',
    eta: '20–30 min',
    districts: ['Godomey', 'Arconville', 'Zogbadjè', 'Tankpè', 'Cococodji', 'Togoudo'],
  },
  {
    city: 'Porto-Novo',
    eta: '20–30 min',
    districts: ['Ouando', 'Djassin', 'Tokpota', 'Catchi', 'Agbokou'],
  },
  {
    city: 'Sèmè-Kpodji',
    eta: '25–35 min',
    districts: ['Ekpè', 'PK10', 'Agblangandan', 'Djeffa'],
  },
  {
    city: 'Ouidah',
    eta: '30–40 min',
    districts: ['Centre-ville', 'Pahou', 'Avlékété', 'Zoungbodji'],
  },
  {
    city: 'Parakou',
    eta: '20–30 min',
    districts: ['Arafat', 'Albarika', 'Zongo', 'Banikanni', 'Titirou'],
  },
]

export default function WhyUs() {
  const [selectedCityIdx, setSelectedCityIdx] = useState(0)
  const currentZone = BENIN_ZONES[selectedCityIdx]

  return (
    <section
      id="why-us"
      className="bg-[#EBF0F6] lg:min-h-[calc(100svh-74px)] flex flex-col justify-center py-16 sm:py-20 lg:py-24 border-b border-[#D6E0EB]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Swiss Hairline Architectural Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#CFDCE9] divide-y lg:divide-y-0 lg:divide-x divide-[#CFDCE9]">
          {METRICS.map((m, idx) => (
            <div
              key={m.label}
              className={`py-8 px-4 sm:px-6 ${idx % 2 === 1 ? 'border-l border-[#CFDCE9] lg:border-l' : ''}`}
            >
              <p className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#0E3864] tracking-[-0.03em] font-heading tabular-nums">
                {m.value}
              </p>
              <p className="mt-2 text-xs sm:text-sm font-semibold text-[#3D526B] leading-snug max-w-[22ch]">
                {m.label}
              </p>
            </div>
          ))}
        </div>

        {/* Asymmetric Split: Guarantees + Interactive Benin Coverage Explorer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2.5">
              <h2 className="text-3xl sm:text-4xl font-black text-[#0E3864] leading-[1.08] tracking-[-0.03em] font-heading">
                Conçu pour inspirer confiance à chaque intervention.
              </h2>
              <p className="text-sm text-[#3D526B] leading-relaxed font-medium">
                Un cadre professionnel clair qui sécurise les particuliers comme les entreprises au Bénin.
              </p>
            </div>

            <div className="divide-y divide-[#CFDCE9] border-t border-[#CFDCE9]">
              {GUARANTEES.map((g) => {
                const Icon = g.icon
                return (
                  <div key={g.title} className="py-4 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-[#0E3864] text-[#FD6D00] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-[15px] font-extrabold text-[#0E3864] font-heading">
                        {g.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#3D526B] leading-relaxed font-medium mt-0.5">
                        {g.desc}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="lg:col-span-7 relative bg-white rounded-3xl border border-[#D6E0EB] p-6 sm:p-8 shadow-[0_16px_40px_-20px_rgba(14,56,100,0.16)] overflow-hidden">
            <BrandMotifPattern variant="navy" opacity={0.02} size="440px" mask="edge-right" />

            <div className="relative z-10 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#0E3864] font-heading">
                    Zones couvertes au Bénin
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A5D75] font-medium mt-1">
                    Sélectionnez une ville pour consulter les quartiers desservis.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EBF0F6] border border-[#D6E0EB] text-xs font-extrabold text-[#0E3864] self-start sm:self-auto tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#FD6D00]" />
                  <span>{currentZone.eta}</span>
                </span>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Villes couvertes au Bénin">
                {BENIN_ZONES.map((z, idx) => {
                  const active = idx === selectedCityIdx
                  return (
                    <button
                      key={z.city}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCityIdx(idx)}
                      className={`px-4 py-2 rounded-full text-xs font-extrabold transition-colors font-heading ${
                        active
                          ? 'bg-[#0E3864] text-white'
                          : 'bg-[#F3F6FA] text-[#0E3864] hover:bg-[#E2EAF2] border border-[#D6E0EB]'
                      }`}
                    >
                      {z.city}
                    </button>
                  )
                })}
              </div>

              <div className="p-5 rounded-2xl bg-[#F3F6FA] border border-[#DCE4EE] space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#0E3864] font-heading">
                  <MapPin className="w-4 h-4 text-[#FD6D00]" />
                  <span>Quartiers actifs à {currentZone.city}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentZone.districts.map((district) => (
                    <Link
                      key={district}
                      to={`/services?search=${encodeURIComponent(district)}`}
                      className="px-3 py-1.5 rounded-lg bg-white border border-[#D6E0EB] hover:border-[#FD6D00] hover:text-[#FD6D00] text-xs font-bold text-[#0E2239] transition-colors"
                    >
                      {district}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <p className="text-xs font-semibold text-[#5B6F86]">
                  Votre quartier n&apos;apparaît pas ? Nos équipes couvrent aussi les zones limitrophes.
                </p>
                <Link
                  to={`/services?search=${encodeURIComponent(currentZone.city)}`}
                  className="group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white text-xs font-extrabold transition-colors shrink-0 font-heading"
                >
                  <span>Commander à {currentZone.city}</span>
                  <ArrowRight className="w-4 h-4 gp-anim-arrow" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
