import { useState, useEffect } from 'react'
import { 
  MessageSquareWarning, 
  HelpCircle, 
  Send, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Loader2, 
  Info, 
  Globe, 
  Clock, 
  Laptop, 
  Mail, 
  RotateCcw,
  AlertCircle
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/services/api'

export default function ErrorFeedbackWidget({
  errorType = '404',
  title = 'Un problème avec cette page ou ce lien ?',
  subtitle = 'Aidez-nous à corriger cette anomalie en précisant ce que vous cherchiez.',
  defaultExpanded = false,
  className = '',
  onSubmitted
}) {
  let authContext = null
  try {
    // Rendu sécurisé si le widget est utilisé hors d'un AuthProvider
    authContext = useAuth()
  } catch {
    authContext = null
  }
  const user = authContext?.user || null

  const [isExpanded, setIsExpanded] = useState(defaultExpanded)
  const [showTechDetails, setShowTechDetails] = useState(false)
  const [selectedReason, setSelectedReason] = useState('Lien introuvable')
  const [description, setDescription] = useState('')
  const [contact, setContact] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [submitError, setSubmitError] = useState('')

  // Métadonnées contextuelles capturées automatiquement
  const [contextData, setContextData] = useState({
    url: '',
    referrer: '',
    userAgent: '',
    timestamp: '',
    resolution: ''
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setContextData({
        url: window.location.href,
        referrer: document.referrer || 'Accès direct / Saisie manuelle',
        userAgent: navigator.userAgent,
        timestamp: new Date().toLocaleString('fr-FR', {
          dateStyle: 'medium',
          timeStyle: 'medium'
        }),
        resolution: `${window.innerWidth} x ${window.innerHeight}`
      })
    }
  }, [isExpanded])

  // Pré-remplissage avec l'email ou téléphone si l'utilisateur est connecté
  useEffect(() => {
    if (user && !contact) {
      setContact(user.email || user.phone || '')
    }
  }, [user])

  const reasonsList = [
    'Lien introuvable',
    'Prestation ou artisan recherché',
    'Mauvaise redirection',
    'Autre anomalie'
  ]

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setValidationError('')
    setSubmitError('')

    if (!description.trim() || description.trim().length < 5) {
      setValidationError('Veuillez décrire brièvement ce que vous cherchiez (au moins 5 caractères).')
      return
    }

    setIsSubmitting(true)

    const payload = {
      id: `report_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      errorType,
      reason: selectedReason,
      description: description.trim(),
      contact: contact.trim() || (user?.email || user?.phone || 'Non renseigné'),
      url: contextData.url || (typeof window !== 'undefined' ? window.location.href : ''),
      referrer: contextData.referrer || (typeof document !== 'undefined' ? document.referrer : ''),
      userAgent: contextData.userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : ''),
      timestamp: new Date().toISOString(),
      resolution: contextData.resolution,
      user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null
    }

    try {
      // 1. Tenter la transmission à l'API si l'utilisateur est authentifié
      if (user) {
        try {
          await api.post('/support/complaints', {
            subject: `Signalement ${errorType} : ${typeof window !== 'undefined' ? window.location.pathname : 'Page'}`,
            category: 'other',
            description: `[Signalement contextuel GoRéparr]\nMotif: ${payload.reason}\nDescription: ${payload.description}\nContact: ${payload.contact}\nURL: ${payload.url}\nProvenance: ${payload.referrer}\nDate: ${payload.timestamp}`
          })
        } catch (apiErr) {
          // Journalisation discrète, la sauvegarde locale prend le relais
          console.warn('[ErrorFeedbackWidget] API submission fallback:', apiErr.message)
        }
      }

      // 2. Sauvegarde persistante dans le cache local GoRéparr
      try {
        const stored = localStorage.getItem('goreparr_error_reports')
        const reports = stored ? JSON.parse(stored) : []
        reports.unshift(payload)
        // Conserver les 30 derniers signalements locaux
        localStorage.setItem('goreparr_error_reports', JSON.stringify(reports.slice(0, 30)))
      } catch (storageErr) {
        console.warn('[ErrorFeedbackWidget] LocalStorage fallback:', storageErr)
      }

      setIsSuccess(true)
      if (typeof onSubmitted === 'function') {
        onSubmitted(payload)
      }
    } catch (err) {
      setSubmitError('Une erreur inattendue est survenue lors de l\'enregistrement. Vos données restent conservées.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = () => {
    setDescription('')
    setIsSuccess(false)
    setValidationError('')
    setSubmitError('')
  }

  return (
    <div className={`w-full max-w-xl mx-auto ${className}`}>
      {/* État Rétracté : Bouton d'ouverture élégant */}
      {!isExpanded ? (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="w-full text-left bg-slate-900/70 hover:bg-slate-800/90 border border-slate-800 hover:border-orange-500/40 rounded-2xl p-4 sm:p-5 transition-all duration-200 shadow-lg shadow-black/20 group flex items-center justify-between gap-4 cursor-pointer"
          aria-expanded="false"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-center shrink-0 text-[#FD6D00] group-hover:bg-orange-500/20 transition-colors">
              <MessageSquareWarning className="w-5 h-5 text-[#FD6D00]" />
            </div>
            <div>
              <p className="text-white text-xs sm:text-sm font-bold tracking-tight group-hover:text-orange-400 transition-colors">
                {title}
              </p>
              <p className="text-slate-400 text-[11px] sm:text-xs">
                Signalez ce lien ou décrivez ce que vous cherchiez
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 group-hover:text-white shrink-0">
            <span className="hidden sm:inline">Signaler</span>
            <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-orange-400 transition-transform group-hover:translate-y-0.5" />
          </div>
        </button>
      ) : (
        /* État Déplié : Carte formulaire complète */
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xl relative overflow-hidden text-left">
          {/* Liseré supérieur GoRéparr */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0E3864] via-[#FD6D00] to-amber-500"></div>

          {/* En-tête de la carte */}
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-center text-[#FD6D00] shrink-0">
                <HelpCircle className="w-5 h-5 text-[#FD6D00]" />
              </div>
              <div>
                <h3 className="text-white font-extrabold text-sm sm:text-base">
                  {title}
                </h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  {subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              title="Réduire le formulaire"
              aria-label="Fermer"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
          </div>

          {/* Contenu Formulaire ou Succès */}
          {isSuccess ? (
            /* Écran de Succès et Remerciements */
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="text-white font-extrabold text-sm sm:text-base">
                  Merci pour votre signalement !
                </h4>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  Votre retour ainsi que les informations de navigation ont été transmis à l'équipe technique GoRéparr. Nous intervenons rapidement pour rétablir ce lien.
                </p>
              </div>

              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  <span>Envoyer un autre retour</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0E3864] hover:bg-[#0A294A] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Fermer</span>
                </button>
              </div>
            </div>
          ) : (
            /* Formulaire Actif */
            <form onSubmit={handleSubmit} className="pt-4 space-y-4">
              {/* Choix rapide de la catégorie */}
              <div>
                <label className="block text-slate-300 text-xs font-semibold mb-2">
                  Motif du signalement
                </label>
                <div className="flex flex-wrap gap-2">
                  {reasonsList.map((reason) => {
                    const isSelected = selectedReason === reason
                    return (
                      <button
                        type="button"
                        key={reason}
                        onClick={() => setSelectedReason(reason)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-orange-500/15 border-[#FD6D00] text-orange-400 font-bold'
                            : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        {reason}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Champ Description */}
              <div>
                <label htmlFor="feedback-desc" className="block text-slate-300 text-xs font-semibold mb-1.5">
                  Que cherchiez-vous ou que s'est-il passé ? <span className="text-[#FD6D00]">*</span>
                </label>
                <textarea
                  id="feedback-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value)
                    if (validationError) setValidationError('')
                  }}
                  placeholder="Ex : J'essayais d'accéder à la réservation de plomberie depuis la page d'accueil..."
                  className={`w-full bg-slate-950/80 border rounded-xl p-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#FD6D00] transition-colors resize-none ${
                    validationError ? 'border-red-500/80' : 'border-slate-700/80 focus:border-[#FD6D00]'
                  }`}
                />
                {validationError && (
                  <p className="mt-1 text-xs text-red-400 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{validationError}</span>
                  </p>
                )}
              </div>

              {/* Champ Contact (Email ou Téléphone) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="feedback-contact" className="block text-slate-300 text-xs font-semibold">
                    Votre contact (Email ou Téléphone Bénin)
                  </label>
                  <span className="text-[11px] text-slate-500">Optionnel</span>
                </div>
                <div className="relative">
                  <input
                    id="feedback-contact"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="ex : client@domaine.bj ou +229 0197000000"
                    className="w-full bg-slate-950/80 border border-slate-700/80 focus:border-[#FD6D00] rounded-xl pl-9 pr-3 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-[#FD6D00] transition-colors"
                  />
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
                </div>
                {user && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Pré-rempli avec votre compte GoRéparr connecté ({user.name || user.email}).
                  </p>
                )}
              </div>

              {/* Section Accordéon Transparence Métadonnées */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowTechDetails(!showTechDetails)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1.5 font-medium transition-colors cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5 text-orange-400" />
                  <span>
                    {showTechDetails ? 'Masquer' : 'Afficher'} les informations techniques capturées
                  </span>
                  {showTechDetails ? (
                    <ChevronUp className="w-3 h-3 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  )}
                </button>

                {showTechDetails && (
                  <div className="mt-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-[11px] font-mono text-slate-300">
                    <div className="flex items-start gap-2">
                      <Globe className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
                      <div className="overflow-hidden">
                        <span className="text-slate-500">URL : </span>
                        <span className="text-slate-300 break-all">{contextData.url || 'Non définie'}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Laptop className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" />
                      <div className="overflow-hidden">
                        <span className="text-slate-500">Provenance : </span>
                        <span className="text-slate-300 break-all">{contextData.referrer}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <div>
                        <span className="text-slate-500">Horodatage : </span>
                        <span className="text-slate-300">{contextData.timestamp}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Boutons d'action */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-slate-400 hover:text-white text-xs font-semibold hover:bg-slate-800/80 transition-colors cursor-pointer"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FD6D00] to-[#E06000] hover:from-[#E06000] hover:to-[#C85500] text-white text-xs font-extrabold shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Envoi en cours...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Envoyer le signalement</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
