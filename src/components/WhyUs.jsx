import { ShieldCheck, Clock, DollarSign, Star, Users, TrendingUp, BadgeCheck, Zap } from 'lucide-react'

/* ─── Static Stat Card (no fake animated counters) ─── */
function StatCard({ value, label, icon: Icon }) {
  return (
    <div className="group flex flex-col items-center gap-3 p-7 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-[#FD6D00]/40 transition-all duration-500">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FD6D00] to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/30 group-hover:scale-110 transition-transform duration-300">
        <Icon className="w-7 h-7 text-white" />
      </div>
      <p className="text-5xl font-black text-white tracking-tight leading-none font-heading">
        {value}
      </p>
      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center">
        {label}
      </p>
    </div>
  )
}

/* ─── Feature Card ─── */
function FeatureCard({ icon: Icon, title, description, accent }) {
  return (
    <div className="group relative flex flex-col gap-5 p-7 rounded-2xl border border-slate-200/80 bg-white hover:border-[#0E3864]/20 hover:shadow-xl hover:shadow-[#0E3864]/6 transition-all duration-500">
      {/* Subtle top-left glow on hover */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#0E3864]/0 to-transparent group-hover:from-[#0E3864]/3 transition-all duration-500 pointer-events-none" />

      {/* Icon */}
      <div className={`relative z-10 w-14 h-14 rounded-2xl flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-300 ${accent}`}>
        <Icon className="w-7 h-7 text-white" />
      </div>

      {/* Content */}
      <div className="relative z-10 space-y-2">
        <h3 className="text-[17px] font-extrabold text-[#0E3864] leading-snug font-heading">
          {title}
        </h3>
        <p className="text-sm text-slate-500 leading-relaxed">
          {description}
        </p>
      </div>

      {/* Bottom accent line on hover */}
      <div className="absolute bottom-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#FD6D00]/60 to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-500 rounded-full" />
    </div>
  )
}

/* ─── Main Component ─── */
export default function WhyUs() {
  const features = [
    {
      icon: DollarSign,
      title: 'Prix fixé avant l\'intervention',
      description: "Le devis est confirmé avant que l'artisan se déplace. Pas de négociation sur place, pas de mauvaise surprise sur la facture.",
      accent: 'bg-gradient-to-br from-[#0E3864] to-[#1a5a9e]',
    },
    {
      icon: ShieldCheck,
      title: 'Artisans certifiés sur dossier',
      description: 'Chaque artisan est sélectionné après vérification de son identité, de ses diplômes et de ses références. Seul 1 candidat sur 3 est retenu.',
      accent: 'bg-gradient-to-br from-[#FD6D00] to-amber-500',
    },
    {
      icon: Zap,
      title: 'Intervention en moins de 20 min',
      description: "Notre système de dispatch intelligent localise l'artisan disponible le plus proche et le mobilise immédiatement pour les urgences.",
      accent: 'bg-gradient-to-br from-[#0E3864] to-[#1a5a9e]',
    },
    {
      icon: Star,
      title: 'Garantie satisfaction 30 jours',
      description: "Résultat insatisfaisant ? Nous organisons une reprise gratuite ou un remboursement intégral — sans discussion ni délai.",
      accent: 'bg-gradient-to-br from-[#FD6D00] to-amber-500',
    },
    {
      icon: BadgeCheck,
      title: 'Paiement Mobile Money sécurisé',
      description: "Payez via MTN MoMo ou Moov Flooz. Votre règlement reste en séquestre jusqu'à la validation de la prestation par vos soins.",
      accent: 'bg-gradient-to-br from-[#0E3864] to-[#1a5a9e]',
    },
    {
      icon: Clock,
      title: 'Disponible 7j/7, urgences 24h/24',
      description: "Fuite d'eau, panne électrique, serrure bloquée... des artisans d'astreinte répondent même la nuit et les week-ends.",
      accent: 'bg-gradient-to-br from-[#FD6D00] to-amber-500',
    },
  ]

  // ⚠️ Mettez à jour ces chiffres avec vos vraies données dans siteConfig.js
  const stats = [
    { value: '—',    label: 'Artisans actifs',          icon: Users },
    { value: '—',    label: 'Interventions réalisées',   icon: TrendingUp },
    { value: '—',    label: 'Note moyenne client',       icon: Star },
    { value: '7j/7', label: 'Disponibilité',             icon: Clock },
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
