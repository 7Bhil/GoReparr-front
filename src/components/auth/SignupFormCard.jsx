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
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import TermsModal from '@/components/ui/TermsModal'
import { SIGNUP_STEPS } from '@/components/auth/signupSteps'

const MAX_NAME_LEN = 50
const MAX_EMAIL_LEN = 100
const MIN_SIGNUP_AGE = 18

function getMaxAdultBirthDate() {
  const d = new Date()
  d.setFullYear(d.getFullYear() - MIN_SIGNUP_AGE)
  return d.toISOString().split('T')[0]
}

function isAtLeastAge(birthDateStr, minAge = MIN_SIGNUP_AGE) {
  if (!birthDateStr) return false
  const birth = new Date(birthDateStr)
  if (Number.isNaN(birth.getTime())) return false
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1
  }
  return age >= minAge
}

export default function SignupFormCard({
  step,
  setStep,
  showSuccess,
  setShowSuccess,
  onSwitchToLogin,
}) {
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

  const totalSteps = SIGNUP_STEPS.length

  const validateStep = (currentStep) => {
    const newErrors = {}

    if (currentStep === 1) {
      const lastTrim = formData.lastName.trim()
      const firstTrim = formData.firstName.trim()
      if (!lastTrim) {
        newErrors.lastName = 'Veuillez entrer votre nom'
      } else if (lastTrim.length > MAX_NAME_LEN) {
        newErrors.lastName = `Le nom ne doit pas dépasser ${MAX_NAME_LEN} caractères`
      } else if (/\d/.test(lastTrim)) {
        newErrors.lastName = 'Le nom ne doit pas contenir de chiffres'
      }
      if (!firstTrim) {
        newErrors.firstName = 'Veuillez entrer votre prénom'
      } else if (firstTrim.length > MAX_NAME_LEN) {
        newErrors.firstName = `Le prénom ne doit pas dépasser ${MAX_NAME_LEN} caractères`
      } else if (/\d/.test(firstTrim)) {
        newErrors.firstName = 'Le prénom ne doit pas contenir de chiffres'
      }
      if (!formData.birthDate) {
        newErrors.birthDate = 'Veuillez renseigner votre date de naissance'
      } else if (new Date(formData.birthDate) >= new Date()) {
        newErrors.birthDate = "La date de naissance doit être antérieure à aujourd'hui"
      } else if (!isAtLeastAge(formData.birthDate, MIN_SIGNUP_AGE)) {
        newErrors.birthDate = `Vous devez avoir au moins ${MIN_SIGNUP_AGE} ans pour créer un compte`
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
      } else if (formData.email.trim().length > MAX_EMAIL_LEN) {
        newErrors.email = `L'email ne doit pas dépasser ${MAX_EMAIL_LEN} caractères`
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
        newErrors.password =
          'Le mot de passe doit respecter tous les critères de sécurité ci-dessous'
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
          const serverErrors = err?.errors || {}
          const mappedFieldErrors = {}
          if (serverErrors.email?.[0]) mappedFieldErrors.email = serverErrors.email[0]
          if (serverErrors.phone?.[0]) mappedFieldErrors.phone = serverErrors.phone[0]
          if (serverErrors.birth_date?.[0]) mappedFieldErrors.birthDate = serverErrors.birth_date[0]
          if (serverErrors.name?.[0]) mappedFieldErrors.lastName = serverErrors.name[0]
          if (serverErrors.password?.[0]) mappedFieldErrors.password = serverErrors.password[0]
          if (serverErrors.department?.[0]) mappedFieldErrors.department = serverErrors.department[0]
          if (serverErrors.commune?.[0]) mappedFieldErrors.commune = serverErrors.commune[0]

          if (Object.keys(mappedFieldErrors).length > 0) {
            setErrors((prev) => ({ ...prev, ...mappedFieldErrors }))
            if (mappedFieldErrors.lastName || mappedFieldErrors.birthDate) {
              setStep(1)
            } else if (mappedFieldErrors.phone || mappedFieldErrors.email || mappedFieldErrors.password) {
              setStep(2)
            } else if (mappedFieldErrors.department || mappedFieldErrors.commune) {
              setStep(3)
            }
          }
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

  const remainingSteps = Math.max(0, totalSteps - step)
  const inputClass = (hasErr) =>
    `w-full px-4 py-3 rounded-xl border text-sm font-medium transition-colors focus:outline-none ${
      hasErr
        ? 'border-red-500 bg-red-50/40 focus:border-red-500'
        : 'border-[#DCE5EF] bg-[#F7F9FC] focus:bg-white focus:border-[#FD6D00]'
    }`

  return (
    <div className="space-y-4">
      <TermsModal
        open={showTerms}
        onClose={() => setShowTerms(false)}
        onAccept={() => {
          setFormData((prev) => ({ ...prev, acceptTerms: true }))
          setErrors((prev) => ({ ...prev, acceptTerms: '' }))
        }}
      />

      {!showSuccess && (
        <div className="bg-white rounded-2xl border border-[#DCE5EF] p-4 space-y-3 shadow-xs">
          <div className="flex justify-between items-center text-xs font-extrabold font-heading tabular-nums">
            <span className="text-[#0E3864]">
              Étape {step} sur {totalSteps}
            </span>
            <span className="text-[#FD6D00]">
              {remainingSteps === 0
                ? 'Dernière étape'
                : `${remainingSteps} étape${remainingSteps > 1 ? 's' : ''} restante${remainingSteps > 1 ? 's' : ''}`}
            </span>
          </div>

          <ol className="grid grid-cols-4 gap-2">
            {SIGNUP_STEPS.map((s) => {
              const Icon = s.icon
              const isDone = s.num < step
              const isCurrent = s.num === step
              return (
                <li key={s.num}>
                  <button
                    type="button"
                    disabled={s.num > step}
                    onClick={() => {
                      if (s.num < step) {
                        setStep(s.num)
                        setErrors({})
                      }
                    }}
                    className={`w-full flex flex-col items-center gap-1.5 text-center transition-all ${
                      s.num < step ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div className="relative flex items-center justify-center">
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1.5 rounded-full border-2 border-dashed border-[#FD6D00]/70 animate-spin"
                          style={{ animationDuration: '9s' }}
                        />
                      )}
                      <span
                        className={`relative w-9 h-9 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                          isDone
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : isCurrent
                            ? 'bg-[#FD6D00] text-white ring-4 ring-[#FD6D00]/20 shadow-sm scale-105'
                            : 'bg-[#EBF0F6] text-[#64768C] border border-[#DCE5EF]'
                        }`}
                      >
                        {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-extrabold leading-tight font-heading ${
                        isCurrent
                          ? 'text-[#FD6D00]'
                          : isDone
                          ? 'text-emerald-700'
                          : 'text-[#64768C]'
                      }`}
                    >
                      {s.title}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      )}

      {showSuccess ? (
        <div className="bg-white rounded-3xl shadow-editorial-md p-8 border border-[#DCE5EF] border-t-4 border-t-emerald-600 text-center space-y-5">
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

          <div className="p-4 bg-[#F7F9FC] border border-[#DCE5EF] rounded-2xl flex items-center justify-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#FD6D00] text-white font-black flex items-center justify-center text-sm font-heading tabular-nums">
              {countdown}
            </div>
            <span className="text-xs sm:text-sm font-bold text-[#0E3864]">
              Redirection vers votre espace dans {countdown} seconde{countdown > 1 ? 's' : ''}...
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-editorial-md p-6 sm:p-8 border border-[#DCE5EF] border-t-4 border-t-[#FD6D00]">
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
                    maxLength={MAX_NAME_LEN}
                    value={formData.lastName}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, lastName: e.target.value }))
                      setErrors((prev) => ({ ...prev, lastName: '' }))
                      setApiError('')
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
                    maxLength={MAX_NAME_LEN}
                    value={formData.firstName}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, firstName: e.target.value }))
                      setErrors((prev) => ({ ...prev, firstName: '' }))
                      setApiError('')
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
                    Date de naissance * (18 ans minimum)
                  </label>
                  <input
                    type="date"
                    max={getMaxAdultBirthDate()}
                    value={formData.birthDate}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, birthDate: e.target.value }))
                      setErrors((prev) => ({ ...prev, birthDate: '' }))
                      setApiError('')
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
                    <div className="flex items-center px-3.5 py-3 bg-[#EBF0F6] border border-r-0 border-[#DCE5EF] rounded-l-xl text-[#0E3864] text-sm font-extrabold font-heading tabular-nums">
                      +229
                    </div>
                    <input
                      type="tel"
                      maxLength={14}
                      value={formData.phone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9\s]/g, '')
                        setFormData((prev) => ({ ...prev, phone: value }))
                        setErrors((prev) => ({ ...prev, phone: '' }))
                        setApiError('')
                      }}
                      placeholder="01 00 00 00 00"
                      className={`flex-1 px-4 py-3 rounded-r-xl border text-sm font-medium transition-colors focus:outline-none tabular-nums ${
                        errors.phone
                          ? 'border-red-500 bg-red-50/40 focus:border-red-500'
                          : 'border-[#DCE5EF] bg-[#F7F9FC] focus:bg-white focus:border-[#FD6D00]'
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
                    maxLength={MAX_EMAIL_LEN}
                    value={formData.email}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                      setErrors((prev) => ({ ...prev, email: '' }))
                      setApiError('')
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
                        <div className="mt-3 p-3.5 bg-[#F7F9FC] border border-[#DCE5EF] rounded-xl space-y-2.5">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-[#4A5D75]">Sécurité du mot de passe</span>
                              <span className={`${strength.textColor} font-extrabold tabular-nums`}>
                                {strength.label} ({score}/4)
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-[#DCE5EF] rounded-full overflow-hidden">
                              <div
                                className={`h-full ${strength.color} ${strength.width} transition-all duration-300 rounded-full`}
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-medium pt-1 border-t border-[#DCE5EF]/70">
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
                    <p className="text-red-600 text-xs font-semibold mt-1">{errors.department}</p>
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
                        ? 'bg-[#EBF0F6] text-[#64768C] cursor-not-allowed'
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
                  <h1 className="text-2xl font-black text-[#0E3864] font-heading">Récapitulatif</h1>
                  <p className="text-xs sm:text-sm text-[#4A5D75] font-medium">
                    Vérifiez vos informations avant validation
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 bg-[#F7F9FC] border border-[#DCE5EF] rounded-xl">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64768C]">
                    Nom &amp; Prénom
                  </p>
                  <p className="font-extrabold text-sm text-[#0E3864]">
                    {formData.lastName} {formData.firstName}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 bg-[#F7F9FC] border border-[#DCE5EF] rounded-xl">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64768C]">
                      Téléphone
                    </p>
                    <p className="font-extrabold text-sm text-[#0E3864] tabular-nums">
                      +229 {formData.phone}
                    </p>
                  </div>
                  <div className="p-3.5 bg-[#F7F9FC] border border-[#DCE5EF] rounded-xl">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64768C]">
                      Localisation
                    </p>
                    <p className="font-extrabold text-sm text-[#0E3864]">
                      {formData.department}, {formData.commune}
                    </p>
                  </div>
                </div>
                <div className="p-3.5 bg-[#F7F9FC] border border-[#DCE5EF] rounded-xl">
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
                      className="w-4 h-4 mt-0.5 rounded border-[#DCE5EF] text-[#FD6D00] focus:ring-[#FD6D00] cursor-pointer"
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
              className="group flex-1 flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-sm transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed font-heading"
            >
              {isSubmitting ? (
                <span>Inscription en cours...</span>
              ) : (
                <>
                  <span>{step === totalSteps ? 'Finaliser' : 'Continuer'}</span>
                  {step < totalSteps && <ArrowRight className="w-4 h-4 gp-anim-arrow" />}
                </>
              )}
            </button>
          </div>

          <p className="text-center text-[#4A5D75] text-sm font-medium mt-6 pt-5 border-t border-[#EEF2F7]">
            Vous avez déjà un compte ?{' '}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="text-[#0E3864] hover:text-[#FD6D00] font-extrabold underline-offset-4 hover:underline font-heading transition-colors"
            >
              Se connecter
            </button>
          </p>
        </div>
      )}
    </div>
  )
}
