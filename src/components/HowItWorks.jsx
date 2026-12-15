import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MapPin,
  ShieldCheck,
  Wrench,
  FileText,
  CheckCircle2,
  ArrowRight,
  Clock,
  Smartphone,
  BadgeCheck,
  Download,
} from 'lucide-react'
import BrandMotifPattern from './ui/BrandMotifPattern'

const MISSION_STEPS = [
  {
    id: 'book',
    num: '01',
    actor: 'Client',
    actorStyle: 'bg-[#FD6D00] text-white',
    title: 'Décrivez la panne et votre quartier',
    desc: 'Vous choisissez la prestation (prix fixe, sur diagnostic ou sur devis) et indiquez votre quartier. Aucun paiement immédiat n’est exigé.',
    icon: MapPin,
  },
  {
    id: 'assign',
    num: '02',
    actor: 'GoRéparr',
    actorStyle: 'bg-emerald-500 text-white',
    title: 'Confirmation de l’artisan en < 30 min',
    desc: "GoRéparr assigne un artisan certifié. Vous recevez sa confirmation avec son nom, sa vérification CNI/ANIP et son heure d'arrivée.",
    icon: ShieldCheck,
  },
  {
    id: 'work',
    num: '03',
    actor: 'GoRéparr & Client',
    actorStyle: 'bg-white/20 text-white',
    title: 'Montant définitif confirmé & intervention',
    desc: 'Pour un prix fixe, le tarif est connu dès la commande. Si un diagnostic ou devis est requis, l’artisan vous confirme le montant définitif avant le début des travaux.',
    icon: Wrench,
  },
  {
    id: 'pay',
    num: '04',
    actor: 'Client → GoRéparr',
    actorStyle: 'bg-[#FD6D00] text-white',
    title: 'Paiement après accord & facture PDF',
    desc: 'Une fois le montant définitif connu ou l’intervention validée, vous réglez par Mobile Money ou espèces et téléchargez votre facture PDF.',
    icon: FileText,
  },
]

export default function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0)

  return (
    <section
      id="how-it-works"
      className="relative bg-[#0E3864] text-white lg:min-h-[calc(100svh-74px)] flex flex-col justify-center py-16 sm:py-20 lg:py-24 border-b border-white/10 overflow-x-clip"
    >
      <BrandMotifPattern variant="white" opacity={0.026} size="520px" mask="radial" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="max-w-2xl mb-14 space-y-3">
          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-white leading-[1.06] tracking-[-0.03em] font-heading">
            Comment se déroule une intervention GoRéparr.
          </h2>
          <p className="text-sm sm:text-base text-white/75 leading-relaxed font-medium">
            Chaque étape indique clairement ce que vous faites (Client) et ce que GoRéparr gère pour vous : confirmation artisan, montant définitif et moment du paiement.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded-full bg-[#FD6D00] text-white">Ce que vous faites (Client)</span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white">Ce que gère GoRéparr</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Clean Interactive Hairline Timeline on Navy */}
          <div className="lg:col-span-6 divide-y divide-white/12 border-y border-white/12">
            {MISSION_STEPS.map((step, idx) => {
              const isActive = idx === activeStep
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`w-full text-left py-5 px-4 sm:px-5 transition-colors flex items-start gap-4 border-l-[3px] ${
                    isActive
                      ? 'border-[#FD6D00] bg-white/[0.08]'
                      : 'border-transparent hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    className={`text-sm font-black font-heading tabular-nums pt-0.5 shrink-0 ${
                      isActive ? 'text-[#FD6D00]' : 'text-white/40'
                    }`}
                  >
                    {step.num}
                  </span>
                  <div className="space-y-1.5 min-w-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${step.actorStyle}`}
                    >
                      {step.actor}
                    </span>
                    <h3
                      className={`text-base sm:text-lg font-extrabold leading-snug font-heading transition-colors ${
                        isActive ? 'text-white' : 'text-white/75'
                      }`}
                    >
                      {step.title}
                    </h3>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed font-medium transition-colors ${
                        isActive ? 'text-white/85' : 'text-white/55'
                      }`}
                    >
                      {step.desc}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Right Column: Live Interactive Client UI Frame */}
          <div className="lg:col-span-6">
            <div className="relative rounded-[28px] bg-[#082544] border border-white/15 p-5 sm:p-7 overflow-hidden shadow-[0_28px_60px_-20px_rgba(4,16,32,0.65)]">
              <BrandMotifPattern variant="orange" opacity={0.035} size="440px" mask="diagonal" />

              <div className="relative z-10 bg-white text-[#0E2239] rounded-2xl border border-white/20 shadow-lg overflow-hidden">
                {/* Mock App Window Bar */}
                <div className="px-5 py-3.5 bg-[#0A2C50] text-white flex items-center justify-between">
                  <span className="text-xs font-extrabold font-heading tracking-wide">
                    Suivi mission · #GR-2026-0418
                  </span>
                  <span className="text-[11px] font-bold text-[#FD6D00] tabular-nums">
                    Étape {activeStep + 1} / 4
                  </span>
                </div>

                {/* Dynamic Screen Body per Active Step */}
                <div className="p-5 sm:p-6 min-h-[260px] flex flex-col justify-between gap-5">
                  {activeStep === 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#FD6D00] font-heading">
                          Demande enregistrée
                        </span>
                        <span className="text-xs font-bold text-[#64768C] tabular-nums">
                          Aujourd&apos;hui · 14:12
                        </span>
                      </div>
                      <div className="p-4 rounded-xl bg-[#F3F6FA] border border-[#DCE4EE] space-y-2">
                        <p className="text-base font-black text-[#0E3864] font-heading">
                          Entretien &amp; recharge climatiseur split
                        </p>
                        <p className="text-xs font-semibold text-[#4A5D75] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FD6D00]" />
                          <span>Cotonou · Haie Vive, Rue des Ambassades</span>
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#EEF2F6]">
                        <span className="text-xs font-bold text-[#64768C]">Tarif officiel garanti</span>
                        <span className="text-lg font-black text-[#0E3864] font-heading tabular-nums">
                          5 000 FCFA
                        </span>
                      </div>
                    </div>
                  )}

                  {activeStep === 1 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-emerald-700 font-heading">
                          Artisan en route
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0E3864] tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#FD6D00]" />
                          <span>Arrivée estimée 14 min</span>
                        </span>
                      </div>
                      <div className="p-4 rounded-xl bg-[#F3F6FA] border border-[#DCE4EE] flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl bg-[#0E3864] text-white font-black flex items-center justify-center font-heading shrink-0">
                          SB
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-black text-[#0E3864] flex items-center gap-1.5 font-heading">
                            <span>Sènou Brice G.</span>
                            <BadgeCheck className="w-4 h-4 text-emerald-600" />
                          </p>
                          <p className="text-xs font-semibold text-[#4A5D75]">
                            Technicien Froid &amp; Climatisation · 6 ans d&apos;exp.
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 text-xs font-bold text-[#0E3864]">
                        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>CNI/ANIP contrôlée</span>
                        </div>
                        <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#FD6D00] shrink-0" />
                          <span>IFU &amp; qualification OK</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeStep === 2 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0E3864] font-heading">
                          Intervention terminée
                        </span>
                        <span className="text-xs font-bold text-emerald-700">
                          Garantie 30 jours activée
                        </span>
                      </div>
                      <ul className="space-y-2.5 text-xs sm:text-sm font-semibold text-[#0E2239]">
                        <li className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F3F6FA] border border-[#DCE4EE]">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Nettoyage filtres &amp; évaporateur effectué</span>
                        </li>
                        <li className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F3F6FA] border border-[#DCE4EE]">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Contrôle pression &amp; refroidissement vérifié</span>
                        </li>
                        <li className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#F3F6FA] border border-[#DCE4EE]">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Validation client enregistrée</span>
                        </li>
                      </ul>
                    </div>
                  )}

                  {activeStep === 3 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-emerald-700 font-heading">
                          Paiement vérifié serveur
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0E3864]">
                          <Smartphone className="w-3.5 h-3.5 text-[#FD6D00]" />
                          <span>MTN MoMo</span>
                        </span>
                      </div>
                      <div className="p-4 rounded-xl bg-[#0E3864] text-white flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-[#FD6D00]" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold font-heading truncate">
                              FAC-2026-0418.pdf
                            </p>
                            <p className="text-[11px] text-white/70 tabular-nums">
                              5 000 FCFA · Acquittée
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FD6D00] text-white text-[11px] font-extrabold shrink-0">
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5D75] font-medium">
                        Disponible à tout moment dans votre espace « Mes factures ».
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t border-[#EEF2F6] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      {MISSION_STEPS.map((s, i) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setActiveStep(i)}
                          aria-label={`Afficher étape ${i + 1}`}
                          className={`h-1.5 rounded-full transition-all ${
                            i === activeStep ? 'w-7 bg-[#FD6D00]' : 'w-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                          }`}
                        />
                      ))}
                    </div>
                    <Link
                      to="/services"
                      className="group inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0E3864] hover:text-[#FD6D00] transition-colors font-heading"
                    >
                      <span>Lancer une commande</span>
                      <ArrowRight className="w-3.5 h-3.5 gp-anim-arrow" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
