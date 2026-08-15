import { useState } from 'react'
import { 
  Briefcase, 
  ShieldCheck, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  Upload, 
  ChevronRight, 
  Sparkles,
  MapPin,
  Award,
  DollarSign,
  Users
} from 'lucide-react'

export default function DashboardBecomeArtisan() {
  const [currentStep, setCurrentStep] = useState(1)
  const [trade, setTrade] = useState('Plomberie')
  const [experience, setExperience] = useState('3-5 ans')
  const [cityZone, setCityZone] = useState('Cotonou & environs')
  const [daysPerWeek, setDaysPerWeek] = useState(5)
  const [applicationSubmitted, setApplicationSubmitted] = useState(false)

  const trades = ['Plomberie', 'Électricité', 'Climatisation / Froid', 'Serrurerie', 'Peinture', 'Menuiserie / Vitrerie']

  // Estimate earnings formula: daysPerWeek * 15000 * 4
  const estimatedMonthlyIncome = (daysPerWeek * 18000 * 4).toLocaleString('fr-FR')

  const handleSubmit = (e) => {
    e.preventDefault()
    setApplicationSubmitted(true)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      {/* Hero Pro Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-orange-600 via-amber-600 to-slate-900 text-white p-6 sm:p-10 shadow-xl border border-orange-500/30">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold mb-3 border border-white/30">
            <Sparkles className="w-3.5 h-3.5" /> Espace Partenaire GoRéparr PRO
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
            Devenez Artisan Partenaire Certifié
          </h1>
          <p className="text-slate-100 text-sm leading-relaxed">
            Rejoignez le réseau N°1 de dépannage à domicile. Développez votre clientèle, gérez vos horaires en toute liberté et percevez vos revenus chaque semaine.
          </p>
        </div>
      </div>

      {/* Benefits KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-extrabold text-slate-900">+350.000 F</p>
            <p className="text-xs text-slate-500">Revenu mensuel moyen</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-extrabold text-slate-900">Paiement Garanti</p>
            <p className="text-xs text-slate-500">Chaque fin de semaine par Mobile Money</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-extrabold text-slate-900">+50 Clients/Mois</p>
            <p className="text-xs text-slate-500">Attribués automatiquement près de chez vous</p>
          </div>
        </div>
      </div>

      {/* Interactive Simulator */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900 mb-1">Simulateur de Revenus Pro</h2>
        <p className="text-xs text-slate-500 mb-6">Estimez vos gains selon votre disponibilité hebdomadaire</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Jours travaillés par semaine: <span className="text-orange-600 font-extrabold text-sm">{daysPerWeek} jours</span></label>
              <input
                type="range"
                min="1"
                max="7"
                value={daysPerWeek}
                onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                className="w-full accent-orange-500 cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Métier principal</label>
              <select 
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                {trades.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900 text-white text-center shadow-lg">
            <span className="text-xs text-slate-400 font-semibold block uppercase tracking-wider">Potentiel de Revenu Estimé</span>
            <p className="text-3xl font-extrabold text-orange-400 mt-1">{estimatedMonthlyIncome} FCFA</p>
            <span className="text-[11px] text-slate-400 mt-1 block">par mois (Base 3 interventions/jour)</span>
          </div>
        </div>
      </div>

      {/* Application Form or Status */}
      {!applicationSubmitted ? (
        <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Formulaire de Candidature Artisan</h2>
            <p className="text-xs text-slate-500">Remplissez les informations ci-dessous pour validation par notre équipe technique.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Spécialité Principale</label>
              <select 
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800"
              >
                {trades.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Années d'expérience</label>
              <select 
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800"
              >
                <option value="1-2 ans">1 à 2 ans</option>
                <option value="3-5 ans">3 à 5 ans</option>
                <option value="5-10 ans">5 à 10 ans</option>
                <option value="+10 ans">Plus de 10 ans</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Zone d'intervention principale</label>
              <input
                type="text"
                value={cityZone}
                onChange={(e) => setCityZone(e.target.value)}
                placeholder="Ex: Cotonou, Calavi, Porto-Novo..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Numéro WhatsApp Pro</label>
              <input
                type="text"
                defaultValue="+229 97 12 34 56"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Pièce d'Identité & Certificats</label>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50 hover:bg-orange-50/30 transition-colors cursor-pointer">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">Glissez-déposez votre CNI ou Diplôme / Attestation</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Format PDF, JPG ou PNG (Max 10MB)</p>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm shadow-lg shadow-orange-500/20 transition-all flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" />
              <span>Soumettre ma candidature</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-lg text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-amber-100 text-amber-600 mx-auto flex items-center justify-center ring-8 ring-amber-50">
            <Clock className="w-10 h-10 animate-pulse" />
          </div>

          <div>
            <span className="text-xs font-mono font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
              Dossier #ART-2026-1049
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-2">Candidature en cours de traitement</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mt-2 leading-relaxed">
              Félicitations ! Notre équipe technique examine vos pièces justificatives. Vous serez contacté sous 24h à 48h pour le test pratique de validation.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 max-w-md mx-auto text-xs text-slate-700 space-y-2 border border-slate-200/70 text-left">
            <div className="flex justify-between">
              <span className="text-slate-400">Spécialité:</span>
              <span className="font-bold">{trade}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Zone d'action:</span>
              <span className="font-bold">{cityZone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Statut du dossier:</span>
              <span className="font-bold text-amber-600">Vérification CNI & Diplômes</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
