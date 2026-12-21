import { useState, useEffect } from 'react'
import SEOHead from '@/components/ui/SEOHead'
import { 
  Briefcase, 
  ShieldCheck, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  Upload, 
  ChevronRight, 
  Award,
  MapPin,
  Smartphone,
  Wrench,
  Car,
  Home,
  AlertTriangle,
  AlertCircle,
  Zap,
  Check,
  Building2,
  DollarSign,
  ArrowRight,
  ArrowLeft,
  Loader2
} from 'lucide-react'
import { beninData, ALL_BENIN_COMMUNES } from '@/data/benin'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { DOMAINS_CONFIG, getCategoriesByDomain } from '@/data/servicesCatalog'

export default function DashboardBecomeArtisan() {
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState(1)
  const [applicationSubmitted, setApplicationSubmitted] = useState(false)
  const [artisanStatus, setArtisanStatus] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [cniFile, setCniFile] = useState(null)
  const [diplomaFile, setDiplomaFile] = useState(null)

  // Form Fields State
  const [formData, setFormData] = useState({
    workshopName: '',         // 1. Nom de l'atelier
    domain: 'batiment',       // 2. Métier / Domaine
    trade: 'Électricité',     // 2b. Spécialité
    whatsapp: '',             // 3. Num whatsapp
    city: 'Porto-Novo',       // 4. Ville / Commune
    neighborhood: '',         // 5. Quartier
    npiNumber: '',            // NPI officiel Bénin (10 chiffres)
    ifuNumber: '',            // IFU DGI Bénin (optionnel)
    workingHours: '08:00 - 19:00', // 6. Horaire de travail
    yearsExperience: '3-5 ans',    // 7. Année d'expérience
    hasTransport: true,       // 8. Moyen de déplacement (booléen)
    hasHomeService: true,     // 9. Intervention à domicile (booléen)
    momoNumber: '',           // 10. Num momo (recevois paiement de l'admin)
    hasEmergencyService: false // 11. Intervention en urgence (booléen)
  })

  const [errors, setErrors] = useState({})

  useEffect(() => {
    // 1. Auto-fill phone into WhatsApp and MoMo if available
    if (user?.phone) {
      const formattedPhone = user.phone.replace('+229', '').trim()
      setFormData(prev => ({
        ...prev,
        whatsapp: prev.whatsapp || formattedPhone,
        momoNumber: prev.momoNumber || formattedPhone
      }))
    }

    // 2. Check if artisan status already submitted
    api.get('/artisan/status')
      .then((res) => {
        const statusObj = res.status || res
        setArtisanStatus(statusObj)
        if (res.has_artisan_profile || statusObj?.verification_status) {
          if (statusObj.verification_status !== 'rejected') {
            setApplicationSubmitted(true)
          }
          if (res.artisan) {
            setFormData(prev => ({
              ...prev,
              workshopName: res.artisan.workshop_name || prev.workshopName,
              domain: res.artisan.domain || prev.domain,
              trade: res.artisan.trade || prev.trade,
              whatsapp: res.artisan.whatsapp_number || prev.whatsapp,
              city: res.artisan.city || prev.city,
              neighborhood: res.artisan.neighborhood || prev.neighborhood,
              workingHours: res.artisan.working_hours || prev.workingHours,
              yearsExperience: res.artisan.years_experience || prev.yearsExperience,
              hasTransport: res.artisan.has_transport ?? prev.hasTransport,
              hasHomeService: res.artisan.has_home_service ?? prev.hasHomeService,
              momoNumber: res.artisan.momo_number || prev.momoNumber,
              hasEmergencyService: res.artisan.has_emergency_service ?? prev.hasEmergencyService
            }))
          }
        }
      })
      .catch(() => {
        // Ignored error if user not logged in or not an artisan yet
      })
  }, [user])

  const [officialTradesByDomain, setOfficialTradesByDomain] = useState({})

  // Fetch dynamic trades from API with fallback to static catalog
  useEffect(() => {
    api.get('/trades')
      .then(res => {
        if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
          const map = {}
          res.data.forEach(t => {
            if (!map[t.domain]) map[t.domain] = []
            map[t.domain].push(t.name)
          })
          setOfficialTradesByDomain(map)
        }
      })
      .catch(() => {
        // Fallback to static catalog handled automatically
      })
  }, [])

  const officialDomains = DOMAINS_CONFIG.map(domain => {
    const dynamicList = officialTradesByDomain[domain.id] || []
    const staticList = getCategoriesByDomain(domain.id) || []
    const combined = Array.from(new Set([...dynamicList, ...staticList]))
    return {
      id: domain.id,
      name: domain.name,
      trades: combined.length > 0 ? combined : staticList
    }
  })

  const workingHourOptions = [
    '08:00 - 18:00 (Standard)',
    '07:00 - 19:00 (Élargi)',
    '08:00 - 22:00 (Soirée)',
    '24h/24 & 7j/7 (Urgences)'
  ]

  const allBeninCities = ALL_BENIN_COMMUNES

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  const validateCurrentStep = () => {
    const newErrors = {}

    if (currentStep === 1) {
      const name = formData.workshopName.trim()
      if (!name) {
        newErrors.workshopName = "Le nom de l'atelier ou de l'entreprise est requis"
      } else if (/^\d+$/.test(name)) {
        newErrors.workshopName = "Le nom de l'entreprise ne peut pas être uniquement composé de chiffres"
      }
    }

    if (currentStep === 2) {
      if (!formData.whatsapp.trim()) {
        newErrors.whatsapp = 'Numéro WhatsApp requis'
      }
      if (!formData.neighborhood.trim()) {
        newErrors.neighborhood = 'Précisez votre quartier'
      }
      if (!formData.momoNumber.trim()) {
        newErrors.momoNumber = 'Numéro Mobile Money obligatoire pour recevoir vos paiements'
      }
      if (!formData.npiNumber.trim()) {
        newErrors.npiNumber = 'Le Numéro Personnel d’Identification (NPI) est obligatoire'
      } else if (!/^\d{10}$/.test(formData.npiNumber.replace(/\s+/g, ''))) {
        newErrors.npiNumber = 'Le NPI doit comporter 10 chiffres'
      }
      if (formData.ifuNumber.trim() && !/^\d{13}$/.test(formData.ifuNumber.replace(/\s+/g, ''))) {
        newErrors.ifuNumber = 'L’IFU doit comporter 13 chiffres s’il est renseigné'
      }
    }

    if (currentStep === 3) {
      if (!cniFile) {
        newErrors.cniFile = "La pièce d'identité (CNI / Photo / Attestation) est obligatoire pour valider votre dossier."
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNextStep = async () => {
    setApiError('')
    if (validateCurrentStep()) {
      if (currentStep < 3) {
        setCurrentStep(currentStep + 1)
      } else {
        setIsSubmitting(true)
        try {
          const payload = new FormData()
          payload.append('workshop_name', formData.workshopName)
          payload.append('domain', formData.domain)
          payload.append('trade', formData.trade)
          payload.append('whatsapp_number', formData.whatsapp)
          payload.append('city', formData.city)
          payload.append('neighborhood', formData.neighborhood)
          payload.append('npi_number', formData.npiNumber.replace(/\s+/g, ''))
          if (formData.ifuNumber.trim()) {
            payload.append('ifu_number', formData.ifuNumber.replace(/\s+/g, ''))
          }
          payload.append('working_hours', formData.workingHours)
          payload.append('years_experience', formData.yearsExperience)
          payload.append('has_transport', formData.hasTransport ? 1 : 0)
          payload.append('has_home_service', formData.hasHomeService ? 1 : 0)
          payload.append('momo_number', formData.momoNumber)
          payload.append('has_emergency_service', formData.hasEmergencyService ? 1 : 0)

          if (cniFile) {
            payload.append('cni_file', cniFile)
          }
          if (diplomaFile) {
            payload.append('certificate_file', diplomaFile)
          }

          await api.post('/artisan/onboard', payload)
          setApplicationSubmitted(true)
        } catch (err) {
          const detail = err?.errors ? Object.values(err.errors).flat().join(' ') : ''
          setApiError(detail || err.message || 'Erreur lors de l\'envoi du dossier. Veuillez vérifier vos informations.')
        } finally {
          setIsSubmitting(false)
        }
      }
    }
  }

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 text-left">
      <SEOHead
        title="Rejoignez le Réseau des Artisans Professionnels au Bénin | GoRéparr PRO"
        description="Inscrivez votre atelier sur GoRéparr Bénin. Recevez des missions régulières à Cotonou, Calavi et Porto-Novo et sécurisez vos paiements par MoMo et Flooz."
        canonical="https://goreparr.com/dashboard/become-artisan"
      />
      
      {/* Hero Banner Pro */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-6 sm:p-10 shadow-xl border border-slate-800">
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/10 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/20 text-orange-400 text-xs font-bold border border-orange-500/30">
            <Award className="w-3.5 h-3.5" /> Espace Partenaire GoRéparr PRO
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Devenez Artisan Partenaire Certifié
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Complétez votre profil professionnel ci-dessous. Dès validation par nos équipes, commencez à recevoir des demandes d'intervention à proximité et percevez vos revenus par Mobile Money.
          </p>
        </div>
      </div>

      {/* Main Form or Confirmation Ticket */}
      {!applicationSubmitted ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          
          {/* Form Wizard Step Indicator Header */}
          <div className="bg-slate-50 border-b border-slate-200/80 p-6 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-slate-900">Dossier de Candidature Artisan</h2>
              <p className="text-xs text-slate-500">Étape {currentStep} sur 3 — Renseignez vos 11 critères professionnels</p>
            </div>

            {/* Steps Pills */}
            <div className="flex items-center gap-2">
              {[
                { step: 1, label: 'Atelier & Métier' },
                { step: 2, label: 'Contact & MoMo' },
                { step: 3, label: 'Modalités Pro' }
              ].map(s => (
                <div 
                  key={s.step} 
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                    currentStep === s.step 
                      ? 'bg-orange-500 text-white shadow-sm' 
                      : currentStep > s.step 
                      ? 'bg-slate-900 text-emerald-400' 
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {currentStep > s.step ? <Check className="w-3.5 h-3.5" /> : <span>{s.step}.</span>}
                  <span className="hidden md:inline">{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleNextStep(); }} className="p-6 sm:p-8 space-y-8">
            
            {/* Global API Error Alert Banner */}
            {apiError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            {/* STEP 1: Atelier & Métier */}
            {currentStep === 1 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-orange-500" /> 1. Identité Professionnelle & Atelier
                  </h3>
                  <p className="text-xs text-slate-500">Présentez votre entreprise ou atelier individuel</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Field 1: NOM DE L'ATELIER */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Nom de l'atelier / Établissement <span className="text-orange-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.workshopName}
                      onChange={(e) => handleInputChange('workshopName', e.target.value)}
                      placeholder="Ex: Atelier Électricité Moderne Dossou & Fils"
                      className={`w-full px-4 py-3 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all ${
                        errors.workshopName ? 'border-red-500 bg-red-50/50' : 'border-slate-200 focus:border-orange-500'
                      }`}
                    />
                    {errors.workshopName && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.workshopName}</p>}
                  </div>

                  {/* Field 2: MÉTIER / DOMAINE */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Domaine d'activité principal <span className="text-orange-500">*</span>
                    </label>
                    <select
                      value={formData.domain}
                      onChange={(e) => {
                        const newDom = e.target.value
                        const domObj = officialDomains.find(d => d.id === newDom)
                        handleInputChange('domain', newDom)
                        if (domObj && domObj.trades.length > 0) {
                          handleInputChange('trade', domObj.trades[0])
                        }
                      }}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                    >
                      {officialDomains.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Field 2b: SPÉCIALITÉ EXACTE */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Spécialité & Métier <span className="text-orange-500">*</span>
                    </label>
                    <select
                      value={formData.trade}
                      onChange={(e) => handleInputChange('trade', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                    >
                      {officialDomains.find(d => d.id === formData.domain)?.trades.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  {/* Field 7: ANNÉE D'EXPÉRIENCE */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Années d'expérience professionnelle <span className="text-orange-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {['1-2 ans', '3-5 ans', '5-10 ans', '+10 ans'].map((exp) => (
                        <button
                          type="button"
                          key={exp}
                          onClick={() => handleInputChange('yearsExperience', exp)}
                          className={`py-3 rounded-2xl text-xs font-bold border transition-all ${
                            formData.yearsExperience === exp 
                              ? 'bg-slate-900 text-white border-slate-900 shadow-sm' 
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {exp}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Coordonnées & Paiement MoMo */}
            {currentStep === 2 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-orange-500" /> 2. Localisation, Contact & Compte de Paiement (MoMo)
                  </h3>
                  <p className="text-xs text-slate-500">Précisez votre zone d'action et votre numéro de virement Mobile Money</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Field 3: NUM WHATSAPP */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Numéro WhatsApp Pro <span className="text-orange-500">*</span>
                    </label>
                    <div className="flex">
                      <span className="px-3.5 py-3 bg-slate-200 border border-r-0 border-slate-300 rounded-l-2xl text-xs font-mono font-extrabold text-slate-700 flex items-center">
                        +229
                      </span>
                      <input
                        type="text"
                        value={formData.whatsapp}
                        onChange={(e) => handleInputChange('whatsapp', e.target.value)}
                        placeholder="97 12 34 56"
                        className={`flex-1 px-4 py-3 bg-slate-50 border rounded-r-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all ${
                          errors.whatsapp ? 'border-red-500 bg-red-50/50' : 'border-slate-200 focus:border-orange-500'
                        }`}
                      />
                    </div>
                    {errors.whatsapp && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.whatsapp}</p>}
                  </div>

                  {/* Field 10: NUM MOMO (Recevoir paiement admin) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Numéro Mobile Money (MTN / Moov) <span className="text-orange-500">*</span>
                    </label>
                    <div className="flex">
                      <span className="px-3.5 py-3 bg-yellow-100 border border-r-0 border-yellow-300 rounded-l-2xl text-xs font-mono font-extrabold text-yellow-900 flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5 text-yellow-700" /> MoMo
                      </span>
                      <input
                        type="text"
                        value={formData.momoNumber}
                        onChange={(e) => handleInputChange('momoNumber', e.target.value)}
                        placeholder="Ex: +229 96 88 77 66"
                        className={`flex-1 px-4 py-3 bg-slate-50 border rounded-r-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all ${
                          errors.momoNumber ? 'border-red-500 bg-red-50/50' : 'border-slate-200 focus:border-orange-500'
                        }`}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Numéro sur lequel l'administration versera vos gains hebdomadaires.</p>
                    {errors.momoNumber && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.momoNumber}</p>}
                  </div>

                  {/* Field 4: VILLE */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Ville / Commune principale <span className="text-orange-500">*</span>
                    </label>
                    <select
                      value={formData.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                    >
                      {allBeninCities.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                  </div>

                  {/* Field 5: QUARTIER */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Quartier d'implantation <span className="text-orange-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.neighborhood}
                      onChange={(e) => handleInputChange('neighborhood', e.target.value)}
                      placeholder="Ex: Haie Vive, Akpakpa, Zogbadjè..."
                      className={`w-full px-4 py-3 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all ${
                        errors.neighborhood ? 'border-red-500 bg-red-50/50' : 'border-slate-200 focus:border-orange-500'
                      }`}
                    />
                    {errors.neighborhood && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.neighborhood}</p>}
                  </div>

                  {/* Champ NPI officiel Bénin */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Numéro NPI (10 chiffres) <span className="text-orange-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={10}
                      value={formData.npiNumber}
                      onChange={(e) => handleInputChange('npiNumber', e.target.value)}
                      placeholder="Ex: 1234567890"
                      className={`w-full px-4 py-3 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all ${
                        errors.npiNumber ? 'border-red-500 bg-red-50/50' : 'border-slate-200 focus:border-orange-500'
                      }`}
                    />
                    {errors.npiNumber && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.npiNumber}</p>}
                  </div>

                  {/* Champ IFU DGI Bénin */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Numéro IFU (Optionnel, 13 chiffres)
                    </label>
                    <input
                      type="text"
                      maxLength={13}
                      value={formData.ifuNumber}
                      onChange={(e) => handleInputChange('ifuNumber', e.target.value)}
                      placeholder="13 chiffres IFU DGI Bénin"
                      className={`w-full px-4 py-3 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none transition-all ${
                        errors.ifuNumber ? 'border-red-500 bg-red-50/50' : 'border-slate-200 focus:border-orange-500'
                      }`}
                    />
                    {errors.ifuNumber && <p className="text-red-500 text-[11px] mt-1 font-semibold">{errors.ifuNumber}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Modalités Pro & Switches (3 Booleans) */}
            {currentStep === 3 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Zap className="w-4 h-4 text-orange-500" /> 3. Modalités d'Intervention & Horaires
                  </h3>
                  <p className="text-xs text-slate-500">Spécifiez vos conditions d'intervention et vos équipements</p>
                </div>

                {/* Field 6: HORAIRE DE TRAVAIL */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Horaire de travail principal <span className="text-orange-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {workingHourOptions.map(h => (
                      <button
                        type="button"
                        key={h}
                        onClick={() => handleInputChange('workingHours', h)}
                        className={`p-3 rounded-2xl text-xs font-bold border text-left transition-all flex items-center justify-between ${
                          formData.workingHours === h 
                            ? 'bg-slate-900 text-white border-slate-900 shadow-sm' 
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-orange-400" />
                          {h}
                        </span>
                        {formData.workingHours === h && <Check className="w-4 h-4 text-orange-400" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3 BOOLEAN TOGGLES: UX UI Custom Switches */}
                <div className="space-y-4 pt-2">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Capacités & Mobilité :</p>
                  
                  {/* Field 8: MOYEN DE DÉPLACEMENT (Booléen) */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                        <Car className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">Moyen de déplacement disponible</p>
                        <p className="text-[11px] text-slate-500">Possédez-vous une moto ou un véhicule pour vous déplacer rapidement chez le client ?</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInputChange('hasTransport', !formData.hasTransport)}
                      className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${
                        formData.hasTransport ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-in-out ${
                        formData.hasTransport ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Field 9: INTERVENTION À DOMICILE (Booléen) */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                        <Home className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">Intervention à domicile</p>
                        <p className="text-[11px] text-slate-500">Acceptez-vous de vous déplacer au domicile ou dans les locaux du client ?</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInputChange('hasHomeService', !formData.hasHomeService)}
                      className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${
                        formData.hasHomeService ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-in-out ${
                        formData.hasHomeService ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Field 11: INTERVENTION EN URGENCE (Booléen) */}
                  <div className="p-4 rounded-2xl bg-red-50/40 border border-red-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">Intervention en urgence (24/7)</p>
                        <p className="text-[11px] text-slate-500">Disponible pour les dépannages d'urgence immédiats (majorés de +30%).</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInputChange('hasEmergencyService', !formData.hasEmergencyService)}
                      className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${
                        formData.hasEmergencyService ? 'bg-red-600' : 'bg-slate-300'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-in-out ${
                        formData.hasEmergencyService ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                </div>

                {/* Upload CNI / IFU / Attestation */}
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Pièce d'Identité ou Attestation Pro (CNI, Photo, IFU) <span className="text-orange-500">*</span>
                  </label>
                  
                  {!cniFile ? (
                    <label className="border-2 border-dashed border-orange-200 hover:border-orange-400 bg-orange-50/30 hover:bg-orange-50/60 rounded-2xl p-6 text-center transition-colors cursor-pointer block group">
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setCniFile(e.target.files[0])
                          }
                        }}
                        className="hidden"
                      />
                      <Upload className="w-8 h-8 text-orange-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                      <p className="text-xs font-extrabold text-slate-900">Cliquez ou glissez votre pièce d'identité / photo</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Formats acceptés : JPG, PNG, WEBP, PDF (Max 10 Mo)</p>
                    </label>
                  ) : (
                    <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-4 shadow-md">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-12 h-12 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center font-bold text-xs shrink-0 border border-orange-500/30">
                          {cniFile.type.includes('pdf') ? 'PDF' : 'IMG'}
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-extrabold text-white truncate">{cniFile.name}</p>
                          <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-0.5 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Fichier prêt à être envoyé ({(cniFile.size / 1024).toFixed(0)} KB)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCniFile(null)}
                        className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-300 hover:text-white font-bold text-xs transition-colors shrink-0"
                      >
                        Changer
                      </button>
                    </div>
                  )}
                  {errors.cniFile && (
                    <p className="text-red-500 text-[11px] mt-2 font-extrabold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> {errors.cniFile}
                    </p>
                  )}
                </div>

                {/* Upload Diplôme / Certificat / Attestation professionnelle */}
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Diplôme, Certificat ou Attestation Professionnelle (Optionnel)
                  </label>
                  {!diplomaFile ? (
                    <label className="border-2 border-dashed border-slate-200 hover:border-orange-300 bg-slate-50/70 hover:bg-orange-50/30 rounded-2xl p-5 text-center transition-colors cursor-pointer block group">
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setDiplomaFile(e.target.files[0])
                          }
                        }}
                        className="hidden"
                      />
                      <Upload className="w-7 h-7 text-slate-400 group-hover:text-orange-500 mx-auto mb-1.5 transition-colors" />
                      <p className="text-xs font-extrabold text-slate-800">Téléverser un diplôme, CAP, CQM ou attestation</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Formats acceptés : JPG, PNG, WEBP, PDF</p>
                    </label>
                  ) : (
                    <div className="p-4 rounded-2xl bg-slate-800 text-white flex items-center justify-between gap-4 shadow-sm">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
                          {diplomaFile.type.includes('pdf') ? 'PDF' : 'DOC'}
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-extrabold text-white truncate">{diplomaFile.name}</p>
                          <p className="text-[11px] text-emerald-300">Diplôme prêt à être transmis</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDiplomaFile(null)}
                        className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-200 font-bold text-xs shrink-0"
                      >
                        Retirer
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Form Footer Controls */}
            <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-5 py-3 rounded-2xl border border-slate-200 font-bold text-slate-700 text-xs hover:bg-slate-50 transition-colors flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Précédent
                </button>
              ) : (
                <div></div>
              )}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleNextStep}
                className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs shadow-lg shadow-orange-500/20 transition-all flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Transmission du dossier...</span>
                  </>
                ) : (
                  <>
                    <span>{currentStep === 3 ? 'Soumettre le dossier complet' : 'Étape suivante'}</span>
                    {currentStep < 3 ? <ArrowRight className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                  </>
                )}
              </button>
            </div>

          </form>

        </div>
      ) : (
        /* SUCCESS / STATUS CARD (Approved or Pending) */
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200/80 shadow-xl space-y-6 animate-in fade-in zoom-in-95 duration-300">
          {(artisanStatus?.verification_status === 'approved' || user?.role === 'artisan') ? (
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Compte Artisan Approuvé & Certifié
                </span>
                <h2 className="text-2xl font-black text-slate-900 mt-3">Votre compte Artisan est Actif !</h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
                  Félicitations, l'administration a validé votre dossier d'artisan certifié GoRéparr. Vous pouvez dès à présent accéder à votre tableau de bord Pro pour recevoir des demandes d'intervention et gérer vos gains.
                </p>
              </div>

              <a 
                href="/artisans" 
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-orange-500/25 transition-all"
              >
                <span>Accéder à mon Espace Pro (Artisan)</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="text-center space-y-2">
              <div className="w-20 h-20 rounded-full bg-amber-100 text-amber-600 mx-auto flex items-center justify-center ring-8 ring-amber-50">
                <Clock className="w-10 h-10 animate-pulse" />
              </div>

              <div>
                <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                  Dossier en cours d'examen par l'Admin
                </span>
                <h2 className="text-2xl font-black text-slate-900 mt-3">Dossier Artisan Transmis avec Succès !</h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
                  L'administration GoRéparr étudie actuellement vos 11 critères professionnels. Dès validation, vous recevrez une notification sur votre espace et votre compte sera promu.
                </p>
              </div>
            </div>
          )}

          {/* Detailed 11-field recap card */}
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <p className="font-extrabold text-slate-900 border-b pb-2">Récapitulatif de votre candidature :</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div>
                <span className="text-slate-400 block text-[10px]">1. Nom de l'atelier :</span>
                <span className="font-bold text-slate-900">{formData.workshopName}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">2. Métier & Spécialité :</span>
                <span className="font-bold text-slate-900">{formData.trade}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">3. Numéro WhatsApp :</span>
                <span className="font-bold text-slate-900">+229 {formData.whatsapp}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">4 & 5. Localisation :</span>
                <span className="font-bold text-slate-900">{formData.city} ({formData.neighborhood})</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">6. Horaires de travail :</span>
                <span className="font-bold text-slate-900">{formData.workingHours}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">7. Expérience :</span>
                <span className="font-bold text-slate-900">{formData.yearsExperience}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">8. Moyen de déplacement :</span>
                <span className={`font-bold ${formData.hasTransport ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {formData.hasTransport ? 'Oui (Véhicule / Moto)' : 'Non'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">9. Intervention à domicile :</span>
                <span className={`font-bold ${formData.hasHomeService ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {formData.hasHomeService ? 'Oui (À domicile)' : 'Non'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">10. Compte MoMo (Paiements admin) :</span>
                <span className="font-bold text-amber-600 font-mono">{formData.momoNumber}</span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">11. Intervention en urgence (24/7) :</span>
                <span className={`font-bold ${formData.hasEmergencyService ? 'text-red-600' : 'text-slate-500'}`}>
                  {formData.hasEmergencyService ? 'Oui (Disponible 24/7)' : 'Non'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
