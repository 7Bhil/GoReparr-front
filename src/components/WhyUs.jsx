import { 
  ReceiptText, 
  UserCheck2, 
  Timer, 
  Award, 
  Smartphone, 
  Headset, 
  Users2, 
  CheckCircle2, 
  Sparkles, 
  CalendarClock 
} from 'lucide-react'

/* ─── Static Stat Card (Clean corporate metric design) ─── */
function StatCard({ value, label, icon: Icon }) {
  return (
    <div className="group flex flex-col items-center gap-3 p-6 sm:p-7 rounded-2xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-[#FD6D00]/40 transition-all duration-300">
      <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#FD6D00] group-hover:scale-105 group-hover:bg-[#FD6D00] group-hover:text-white transition-all duration-300 shadow-sm">
        <Icon className="w-6 h-6 stroke-[2]" />
      </div>
      <p className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-none font-heading">
        {value}
      </p>
      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest text-center">
        {label}
      </p>
    </div>
  )
}

/* ─── Feature Card (Clean institutional style: subtle borders, crisp corporate icon badges) ─── */
function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="group relative flex flex-col gap-5 p-7 rounded-2xl border border-slate-200/90 bg-white hover:border-[#0E3864]/30 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300">
      {/* Icon Badge: Professional solid dark navy with warm accent border */}
      <div className="w-13 h-13 w-12 h-12 rounded-xl bg-[#0E3864]/5 border border-[#0E3864]/15 flex items-center justify-center text-[#0E3864] group-hover:bg-[#0E3864] group-hover:text-white group-hover:border-[#0E3864] transition-all duration-300 shadow-2xs">
        <Icon className="w-6 h-6 stroke-[2]" />
      </div>

      {/* Content */}
      <div className="space-y-2">
        <h3 className="text-base font-extrabold text-[#0E3864] leading-snug font-heading group-hover:text-slate-900 transition-colors">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
          {description}
        </p>
      </div>

      {/* Bottom accent indicator */}
      <div className="absolute bottom-0 left-7 right-7 h-[2px] bg-[#FD6D00] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left rounded-full" />
    </div>
  )
}

/* ─── Main Component ─── */
export default function WhyUs() {
  const features = [
    {
      icon: ReceiptText,
      title: 'Tarif officiel & transparent',
      description: "Le barème est fixé et communiqué avant l'intervention. Aucun marchandage sur place, aucune mauvaise surprise sur votre facture.",
    },
    {
      icon: UserCheck2,
      title: 'Artisans certifiés et vérifiés',
      description: "Identité vérifiée (CNI béninoise), qualifications professionnelles contrôlées et charte de qualité signée avant toute mise en relation.",
    },
    {
      icon: Timer,
      title: 'Prise en charge express',
      description: "Mise en relation rapide avec les artisans géographiquement disponibles dans votre zone (Cotonou, Calavi et environs).",
    },
    {
      icon: Award,
      title: 'Garantie d\'intervention 30 jours',
      description: "En cas d'anomalie post-dépannage, GoRéparr prend en charge la révision du travail ou le règlement du litige dans le cadre de notre garantie.",
    },
    {
      icon: Smartphone,
      title: 'Règlement Mobile Money sécurisé',
      description: "Paiement via MTN MoMo, Moov Money ou Celtiis Cash. Les fonds sont sécurisés jusqu'à la finalisation constatée de la prestation.",
    },
    {
      icon: Headset,
      title: 'Assistance client dédiée au Bénin',
      description: "Notre équipe locale de régulation et de support vous accompagne par appel ou WhatsApp pour suivre vos interventions.",
    },
  ]

  // ⚠️ Chiffres indicatifs de la plateforme
  const stats = [
    { value: '—',    label: 'Artisans certifiés',         icon: Users2 },
    { value: '—',    label: 'Interventions suivies',      icon: CheckCircle2 },
    { value: '—',    label: 'Indice de satisfaction',     icon: Sparkles },
    { value: '7j/7', label: 'Disponibilité du service',   icon: CalendarClock },
  ]

  return (
    <section id="why-us" className="py-24 px-4 sm:px-6 lg:px-8 bg-[#F9FAFB] font-sans">
      <div className="max-w-7xl mx-auto space-y-20">

        {/* ── Section Header ── */}
        <div className="max-w-2xl">
          <h2 className="text-4xl sm:text-5xl font-black text-[#0E3864] leading-tight tracking-tight font-heading">
            Pourquoi choisir{' '}
            <span className="text-[#FD6D00]">GoRéparr</span>&nbsp;?
          </h2>
          <p className="mt-4 text-lg text-slate-500 leading-relaxed">
            La seule plateforme béninoise qui vous garantit un artisan certifié,
            un prix fixe et une satisfaction totale — ou remboursé.
          </p>
        </div>

        {/* ── Feature Grid ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feat, i) => (
            <FeatureCard key={i} {...feat} />
          ))}
        </div>

        {/* ── Stats Banner ── */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#051930] via-[#0E3864] to-[#051930] shadow-2xl shadow-[#0E3864]/40">
          {/* Ambient glows */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#FD6D00]/15 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-400/8 rounded-full blur-[120px] pointer-events-none" />
          {/* Dot grid texture */}
          <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none" />

          <div className="relative z-10 px-8 py-14 md:px-16 md:py-16">
            {/* Header */}
            <div className="text-center mb-12">
              <h3 className="text-3xl sm:text-4xl font-black text-white font-heading tracking-tight">
                La confiance,{' '}
                <span className="text-[#FD6D00]">en chiffres</span>
              </h3>
              <p className="mt-3 text-slate-400 text-base max-w-md mx-auto">
                Des résultats concrets qui témoignent de l'excellence de notre réseau d'artisans certifiés au Bénin.
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((s, i) => (
                <StatCard key={i} {...s} />
              ))}
            </div>

            {/* CTAs */}
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="/services"
                className="px-8 py-3.5 bg-[#FD6D00] hover:bg-[#E06000] text-white font-bold text-sm rounded-xl shadow-lg shadow-[#FD6D00]/30 transition-all hover:scale-105 font-heading"
              >
                Réserver un artisan
              </a>
              <a
                href="/artisans"
                className="px-8 py-3.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm rounded-xl transition-all"
              >
                Rejoindre le réseau Pro
              </a>
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
