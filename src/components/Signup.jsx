import { useState, useEffect } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  User,
  Phone,
  MapPin,
  CheckCircle,
  Check,
  Circle,
  Eye,
  EyeOff,
} from 'lucide-react'
import { beninData } from '@/data/benin'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import BrandMotifPattern from '@/components/ui/BrandMotifPattern'
import logoLightImg from '@/assets/logo9.png'
import logoImg from '@/assets/logo sans bg.png'
import TermsModal from '@/components/ui/TermsModal'

const STEP_META = [
  { num: 1, title: 'Identité', subtitle: 'Nom, prénom et date de naissance', icon: User },
  { num: 2, title: 'Coordonnées', subtitle: 'Téléphone, email et mot de passe', icon: Phone },
  { num: 3, title: 'Localisation', subtitle: 'Département et commune au Bénin', icon: MapPin },
  { num: 4, title: 'Validation', subtitle: 'Vérification et conditions', icon: CheckCircle },
]

export default function Signup() {
  const [step, setStep] = useState(1)
  const [showSuccess, setShowSuccess] = useState(false)
  const [showTerms, setShowTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    lastName: '',
    firstName: '',
    birthDate: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: '',
    commune: '',
    acceptTerms: false,
  })
  const [errors, setErrors] = useState({})
  const [countdown, setCountdown] = useState(3)
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { register } = useAuth()

  useEffect(() => {
    let timer
    if (showSuccess) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [showSuccess])

  useEffect(() => {
    if (showSuccess && countdown <= 0) {
      navigate('/dashboard')
    }
  }, [showSuccess, countdown, navigate])

  const totalSteps = 4

  const validateStep = (currentStep) => {
    const newErrors = {}

    if (currentStep === 1) {
      if (!formData.lastName.trim()) {
        newErrors.lastName = 'Veuillez entrer votre nom'
      } else if (/\d/.test(formData.lastName)) {
        newErrors.lastName = 'Le nom ne doit pas contenir de chiffres'
      }
      if (!formData.firstName.trim()) {
        newErrors.firstName = 'Veuillez entrer votre prénom'
      } else if (/\d/.test(formData.firstName)) {
        newErrors.firstName = 'Le prénom ne doit pas contenir de chiffres'
      }
      if (!formData.birthDate) {
        newErrors.birthDate = 'Veuillez renseigner votre date de naissance'
      } else if (new Date(formData.birthDate) >= new Date()) {
        newErrors.birthDate = "La date de naissance doit être antérieure à aujourd'hui"
      }
    }

    if (currentStep === 2) {
      if (!formData.phone.trim()) {
        newErrors.phone = 'Veuillez entrer votre numéro de téléphone'
      } else if (!/^[0-9]{10}$/.test(formData.phone.replace(/\s/g, ''))) {
        newErrors.phone = 'Le numéro doit contenir 10 chiffres'
      }
      if (!formData.email.trim()) {
        newErrors.email = 'Veuillez entrer votre email'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'Veuillez entrer un email valide'
      }

      const pwd = formData.password || ''
      const hasMinLen = pwd.length >= 8
      const hasNum = /\d/.test(pwd)
      const hasSpecial = /[!@#$%^&*(),.?":{}|<>_\-/\\]/.test(pwd)
      const hasUpper = /[A-Z]/.test(pwd)

      if (!pwd) {
        newErrors.password = 'Veuillez entrer un mot de passe'
      } else if (!hasMinLen || !hasNum || !hasSpecial || !hasUpper) {
        newErrors.password = 'Le mot de passe doit respecter tous les critères de sécurité ci-dessous'
      }

      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'Veuillez confirmer votre mot de passe'
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Les mots de passe ne correspondent pas'
      }
    }

    if (currentStep === 3) {
      if (!formData.department) {
        newErrors.department = 'Veuillez sélectionner un département'
      }
      if (!formData.commune) {
        newErrors.commune = 'Veuillez sélectionner une commune'
      }
    }

    if (currentStep === 4) {
      if (!formData.acceptTerms) {
        newErrors.acceptTerms =
          "Veuillez accepter les conditions d'utilisation pour finaliser votre inscription"
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = async () => {
    setApiError('')
    if (validateStep(step)) {
      if (step < totalSteps) {
        setStep(step + 1)
      } else {
        setIsSubmitting(true)
        try {
          await register({
            name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
            email: formData.email,
            phone: `+229${formData.phone.replace(/\s/g, '')}`,
            department: formData.department || null,
            commune: formData.commune || null,
            birth_date: formData.birthDate || null,
            password: formData.password,
            role: 'client',
          })
          setShowSuccess(true)
        } catch (err) {
          setApiError(err.message || "Erreur lors de l'inscription. Veuillez réessayer.")
        } finally {
          setIsSubmitting(false)
        }
      }
    }
  }

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1)
      setErrors({})
    }
  }

  const handleDepartmentChange = (e) => {
    const department = e.target.value
    setFormData((prev) => ({ ...prev, department, commune: '' }))
    setErrors((prev) => ({ ...prev, department: '', commune: '' }))
  }

  const handleCommuneChange = (e) => {
    const commune = e.target.value
    setFormData((prev) => ({ ...prev, commune }))
    setErrors((prev) => ({ ...prev, commune: '' }))
  }

  const getCommunes = () => {
    const selectedDept = beninData.departments.find((dept) => dept.name === formData.department)
    return selectedDept ? Array.from(new Set(selectedDept.communes)) : []
  }

  const progress = (step / totalSteps) * 100
  const inputClass = (hasErr) =>
    `w-full px-4 py-3 rounded-xl border text-sm font-medium transition-colors focus:outline-none ${
      hasErr
        ? 'border-red-500 bg-red-50/40 focus:border-red-500'
        : 'border-[#E6E0D6] bg-[#FAF8F5]/60 focus:bg-white focus:border-[#FD6D00]'
    }`

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col lg:flex-row font-sans text-[#0E2239]">
      <TermsModal
        open={showTerms}
        onClose={() => setShowTerms(false)}
        onAccept={() => {
          setFormData((prev) => ({ ...prev, acceptTerms: true }))
          setErrors((prev) => ({ ...prev, acceptTerms: '' }))
        }}
      />

      {/* Left Navy Brand & Live Steps Panel */}
      <aside className="hidden lg:flex lg:w-[44%] xl:w-[42%] relative bg-[#0E3864] text-white p-12 xl:p-16 flex-col justify-between overflow-hidden border-r-[6px] border-[#FD6D00]">
        <BrandMotifPattern variant="white" opacity={0.028} size="480px" />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center group">
            <img
              src={logoLightImg}
              alt="GoRéparr"
              className="h-14 w-auto object-contain group-hover:scale-[1.03] transition-transform"
            />
          </Link>
        </div>

        <div className="relative z-10 space-y-8 max-w-md">
          <div className="space-y-3">
            <h2 className="text-3xl xl:text-4xl font-black text-white leading-[1.08] tracking-[-0.025em] font-heading">
              Rejoignez <span className="text-[#FD6D00]">GoRéparr</span> en 2 minutes.
            </h2>
            <p className="text-sm text-white/80 leading-relaxed font-medium">
              Créez votre compte gratuit pour commander un artisan certifié, suivre vos interventions et télécharger vos factures PDF.
            </p>
          </div>

          {/* Vertical Step Tracker */}
          <ol className="space-y-4">
            {STEP_META.map((item) => {
              const done = step > item.num || showSuccess
              const active = step === item.num && !showSuccess
              return (
                <li key={item.num} className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 transition-colors font-heading tabular-nums ${
                      done
                        ? 'bg-emerald-500 text-white'
                        : active
                        ? 'bg-[#FD6D00] text-white shadow-sm'
                        : 'bg-white/10 text-white/60 border border-white/15'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : `0${item.num}`}
                  </div>
                  <div>
                    <p
                      className={`text-sm font-extrabold font-heading ${
                        active || done ? 'text-white' : 'text-white/60'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-white/65 font-medium">{item.subtitle}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        <p className="relative z-10 text-xs text-white/60 font-medium">
          © 2026 GoRéparr Bénin · Données protégées
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="flex-1 flex flex-col justify-center items-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-lg space-y-5">
          {/* Top bar */}
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4A5D75] hover:text-[#0E3864] transition-colors font-heading"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour à l&apos;accueil</span>
            </Link>
            <Link to="/" className="lg:hidden">
              <img src={logoImg} alt="GoRéparr" className="h-9 w-auto object-contain" />
            </Link>
          </div>

          {/* Mobile/Compact Progress Bar */}
          {!showSuccess && (
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-extrabold font-heading tabular-nums">
                <span className="text-[#0E3864]">
                  Étape {step} sur {totalSteps}
                </span>
                <span className="text-[#FD6D00]">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 bg-[#E6E0D6] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FD6D00] transition-all duration-300 ease-out rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Success State */}
          {showSuccess ? (
            <div className="bg-white rounded-3xl shadow-editorial-md p-8 border border-[#E6E0D6] border-t-4 border-t-emerald-600 text-center space-y-5">
              <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center mx-auto text-white shadow-sm">
                <Check className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-black text-[#0E3864] font-heading">
                  Inscription réussie !
                </h1>
                <p className="text-sm text-[#4A5D75] font-medium">
                  Bienvenue sur GoRéparr. Votre compte client est prêt.
                </p>
              </div>

              <div className="p-4 bg-[#FAF8F5] border border-[#E6E0D6] rounded-2xl flex items-center justify-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FD6D00] text-white font-black flex items-center justify-center text-sm font-heading tabular-nums">
                  {countdown}
                </div>
                <span className="text-xs sm:text-sm font-bold text-[#0E3864]">
                  Redirection vers votre espace dans {countdown} seconde{countdown > 1 ? 's' : ''}...
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl shadow-editorial-md p-6 sm:p-8 border border-[#E6E0D6] border-t-4 border-t-[#FD6D00]">
              {apiError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold"
                >
                  {apiError}
                </div>
              )}

              {/* Step 1: Identité */}
              {step === 1 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 bg-[#0E3864] rounded-xl flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-[#FD6D00]" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-black text-[#0E3864] font-heading">
                        Votre identité
                      </h1>
                      <p className="text-xs sm:text-sm text-[#4A5D75] font-medium">
                        Renseignez votre nom, prénom et date de naissance
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Nom *
                      </label>
                      <input
                        type="text"
                        value={formData.lastName}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, lastName: e.target.value }))
                          setErrors((prev) => ({ ...prev, lastName: '' }))
                        }}
                        placeholder="Ex: Kpodé"
                        className={inputClass(errors.lastName)}
                      />
                      {errors.lastName && (
                        <p className="text-red-600 text-xs font-semibold mt-1">{errors.lastName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Prénom *
                      </label>
                      <input
                        type="text"
                        value={formData.firstName}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, firstName: e.target.value }))
                          setErrors((prev) => ({ ...prev, firstName: '' }))
                        }}
                        placeholder="Ex: Jean"
                        className={inputClass(errors.firstName)}
                      />
                      {errors.firstName && (
                        <p className="text-red-600 text-xs font-semibold mt-1">{errors.firstName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Date de naissance *
                      </label>
                      <input
                        type="date"
                        max={new Date().toISOString().split('T')[0]}
                        value={formData.birthDate}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, birthDate: e.target.value }))
                          setErrors((prev) => ({ ...prev, birthDate: '' }))
                        }}
                        className={inputClass(errors.birthDate)}
                      />
                      {errors.birthDate && (
                        <p className="text-red-600 text-xs font-semibold mt-1">{errors.birthDate}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Coordonnées */}
              {step === 2 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 bg-[#0E3864] rounded-xl flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5 text-[#FD6D00]" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-black text-[#0E3864] font-heading">
                        Vos coordonnées
                      </h1>
                      <p className="text-xs sm:text-sm text-[#4A5D75] font-medium">
                        Entrez vos informations de contact et sécurité
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Numéro de téléphone *
                      </label>
                      <div className="flex">
                        <div className="flex items-center px-3.5 py-3 bg-[#F2EFE9] border border-r-0 border-[#E6E0D6] rounded-l-xl text-[#0E3864] text-sm font-extrabold font-heading tabular-nums">
                          +229
                        </div>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^0-9\s]/g, '')
                            setFormData((prev) => ({ ...prev, phone: value }))
                            setErrors((prev) => ({ ...prev, phone: '' }))
                          }}
                          placeholder="01 00 00 00 00"
                          className={`flex-1 px-4 py-3 rounded-r-xl border text-sm font-medium transition-colors focus:outline-none tabular-nums ${
                            errors.phone
                              ? 'border-red-500 bg-red-50/40 focus:border-red-500'
                              : 'border-[#E6E0D6] bg-[#FAF8F5]/60 focus:bg-white focus:border-[#FD6D00]'
                          }`}
                        />
                      </div>
                      {errors.phone && (
                        <p className="text-red-600 text-xs font-semibold mt-1">{errors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Email *
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => {
                          setFormData((prev) => ({ ...prev, email: e.target.value }))
                          setErrors((prev) => ({ ...prev, email: '' }))
                        }}
                        placeholder="exemple@email.com"
                        className={inputClass(errors.email)}
                      />
                      {errors.email && (
                        <p className="text-red-600 text-xs font-semibold mt-1">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Mot de passe *
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={formData.password}
                          onChange={(e) => {
                            setFormData((prev) => ({ ...prev, password: e.target.value }))
                            setErrors((prev) => ({ ...prev, password: '' }))
                          }}
                          placeholder="••••••••"
                          className={`${inputClass(errors.password)} pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Masquer' : 'Afficher'}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64768C] hover:text-[#0E3864]"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {formData.password &&
                        (() => {
                          const rules = [
                            { ok: formData.password.length >= 8, label: 'Au moins 8 caractères' },
                            { ok: /\d/.test(formData.password), label: 'Au moins 1 chiffre (0-9)' },
                            { ok: /[A-Z]/.test(formData.password), label: 'Au moins 1 majuscule (A-Z)' },
                            {
                              ok: /[!@#$%^&*(),.?":{}|<>_\-/\\]/.test(formData.password),
                              label: '1 caractère spécial (@#$%)',
                            },
                          ]
                          const score = rules.filter((r) => r.ok).length
                          const strength =
                            score <= 1
                              ? { label: 'Faible', color: 'bg-red-500', textColor: 'text-red-600', width: 'w-1/4' }
                              : score === 2
                              ? { label: 'Moyen', color: 'bg-amber-500', textColor: 'text-amber-700', width: 'w-2/4' }
                              : score === 3
                              ? { label: 'Bon', color: 'bg-[#0E3864]', textColor: 'text-[#0E3864]', width: 'w-3/4' }
                              : { label: 'Très robuste', color: 'bg-emerald-600', textColor: 'text-emerald-700', width: 'w-full' }

                          return (
                            <div className="mt-3 p-3.5 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl space-y-2.5">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-xs font-bold">
                                  <span className="text-[#4A5D75]">Sécurité du mot de passe</span>
                                  <span className={`${strength.textColor} font-extrabold tabular-nums`}>
                                    {strength.label} ({score}/4)
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-[#E6E0D6] rounded-full overflow-hidden">
                                  <div
                                    className={`h-full ${strength.color} ${strength.width} transition-all duration-300 rounded-full`}
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-medium pt-1 border-t border-[#E6E0D6]/70">
                                {rules.map((r) => (
                                  <div
                                    key={r.label}
                                    className={`flex items-center gap-1.5 ${
                                      r.ok ? 'text-emerald-700 font-bold' : 'text-[#64768C]'
                                    }`}
                                  >
                                    {r.ok ? (
                                      <Check className="w-3.5 h-3.5 shrink-0" />
                                    ) : (
                                      <Circle className="w-3 h-3 shrink-0" />
                                    )}
                                    <span>{r.label}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        })()}

                      {errors.password && (
                        <p className="text-red-600 text-xs font-semibold mt-1">{errors.password}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Confirmer le mot de passe *
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={formData.confirmPassword}
                          onChange={(e) => {
                            setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }))
                            setErrors((prev) => ({ ...prev, confirmPassword: '' }))
                          }}
                          placeholder="••••••••"
                          className={`${inputClass(errors.confirmPassword)} pr-11`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={showConfirmPassword ? 'Masquer' : 'Afficher'}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64768C] hover:text-[#0E3864]"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {errors.confirmPassword && (
                        <p className="text-red-600 text-xs font-semibold mt-1">
                          {errors.confirmPassword}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Localisation */}
              {step === 3 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 bg-[#0E3864] rounded-xl flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5 text-[#FD6D00]" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-black text-[#0E3864] font-heading">
                        Votre localisation
                      </h1>
                      <p className="text-xs sm:text-sm text-[#4A5D75] font-medium">
                        Sélectionnez votre département et commune
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Département *
                      </label>
                      <select
                        value={formData.department}
                        onChange={handleDepartmentChange}
                        className={`${inputClass(errors.department)} cursor-pointer bg-white`}
                      >
                        <option value="">Sélectionnez un département</option>
                        {beninData.departments.map((dept) => (
                          <option key={dept.name} value={dept.name}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                      {errors.department && (
                        <p className="text-red-600 text-xs font-semibold mt-1">
                          {errors.department}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-1.5 font-heading">
                        Commune *
                      </label>
                      <select
                        value={formData.commune}
                        onChange={handleCommuneChange}
                        disabled={!formData.department}
                        className={`${inputClass(errors.commune)} ${
                          !formData.department
                            ? 'bg-[#F2EFE9] text-[#64768C] cursor-not-allowed'
                            : 'cursor-pointer bg-white'
                        }`}
                      >
                        <option value="">
                          {formData.department
                            ? 'Sélectionnez une commune'
                            : "Sélectionnez d'abord un département"}
                        </option>
                        {getCommunes().map((commune) => (
                          <option key={commune} value={commune}>
                            {commune}
                          </option>
                        ))}
                      </select>
                      {errors.commune && (
                        <p className="text-red-600 text-xs font-semibold mt-1">{errors.commune}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Récapitulatif */}
              {step === 4 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-11 h-11 bg-[#0E3864] rounded-xl flex items-center justify-center shrink-0">
                      <CheckCircle className="w-5 h-5 text-[#FD6D00]" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-black text-[#0E3864] font-heading">
                        Récapitulatif
                      </h1>
                      <p className="text-xs sm:text-sm text-[#4A5D75] font-medium">
                        Vérifiez vos informations avant validation
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3.5 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64768C]">
                        Nom &amp; Prénom
                      </p>
                      <p className="font-extrabold text-sm text-[#0E3864]">
                        {formData.lastName} {formData.firstName}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#64768C]">
                          Téléphone
                        </p>
                        <p className="font-extrabold text-sm text-[#0E3864] tabular-nums">
                          +229 {formData.phone}
                        </p>
                      </div>
                      <div className="p-3.5 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#64768C]">
                          Localisation
                        </p>
                        <p className="font-extrabold text-sm text-[#0E3864]">
                          {formData.department}, {formData.commune}
                        </p>
                      </div>
                    </div>
                    <div className="p-3.5 bg-[#FAF8F5] border border-[#E6E0D6] rounded-xl">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64768C]">
                        Email
                      </p>
                      <p className="font-extrabold text-sm text-[#0E3864] break-all">
                        {formData.email}
                      </p>
                    </div>

                    <div className="pt-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.acceptTerms}
                          onChange={(e) => {
                            setFormData((prev) => ({ ...prev, acceptTerms: e.target.checked }))
                            setErrors((prev) => ({ ...prev, acceptTerms: '' }))
                          }}
                          className="w-4 h-4 mt-0.5 rounded border-[#E6E0D6] text-[#FD6D00] focus:ring-[#FD6D00] cursor-pointer"
                        />
                        <span className="text-xs text-[#4A5D75] font-medium leading-relaxed">
                          J&apos;ai lu et j&apos;accepte les{' '}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              setShowTerms(true)
                            }}
                            className="text-[#FD6D00] font-extrabold hover:underline"
                          >
                            conditions générales d&apos;utilisation
                          </button>{' '}
                          et la politique de confidentialité de GoRéparr *
                        </span>
                      </label>
                      {errors.acceptTerms && (
                        <p className="text-red-600 text-xs font-semibold mt-1.5 ml-6">
                          {errors.acceptTerms}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex gap-3 mt-7">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#0E3864] text-[#0E3864] hover:bg-[#0E3864] hover:text-white font-extrabold text-sm transition-colors font-heading"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Retour</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-sm transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed font-heading"
                >
                  {isSubmitting ? (
                    <span>Inscription en cours...</span>
                  ) : (
                    <>
                      <span>{step === totalSteps ? 'Finaliser' : 'Continuer'}</span>
                      {step < totalSteps && <ArrowRight className="w-4 h-4" />}
                    </>
                  )}
                </button>
              </div>

              <p className="text-center text-[#4A5D75] text-sm font-medium mt-6 pt-5 border-t border-[#F2EFE9]">
                Vous avez déjà un compte ?{' '}
                <Link
                  to="/login"
                  className="text-[#0E3864] hover:text-[#FD6D00] font-extrabold underline-offset-4 hover:underline font-heading"
                >
                  Se connecter
                </Link>
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
