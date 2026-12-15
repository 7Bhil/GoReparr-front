import { useState, useEffect } from 'react'
import { ArrowRight, ArrowLeft, User, Phone, MapPin, CheckCircle, Mail, Lock, Check, Eye, EyeOff } from 'lucide-react'
import { beninData } from '@/data/benin'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import logoImg from '@/assets/logo sans bg.png'
import TermsModal from '@/components/ui/TermsModal'
import { getMaxAdultBirthDate, isAtLeastAge, MIN_USER_AGE } from '@/utils/age'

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
    acceptTerms: false
  })
  const [errors, setErrors] = useState({})

  const [countdown, setCountdown] = useState(3)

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
      } else if (formData.lastName.trim().length > 50) {
        newErrors.lastName = 'Maximum 50 caractères autorisés'
      } else if (/\d/.test(formData.lastName)) {
        newErrors.lastName = 'Le nom ne doit pas contenir de chiffres'
      }
      if (!formData.firstName.trim()) {
        newErrors.firstName = 'Veuillez entrer votre prénom'
      } else if (formData.firstName.trim().length > 50) {
        newErrors.firstName = 'Maximum 50 caractères autorisés'
      } else if (/\d/.test(formData.firstName)) {
        newErrors.firstName = 'Le prénom ne doit pas contenir de chiffres'
      }
      if (!formData.birthDate) {
        newErrors.birthDate = 'Veuillez renseigner votre date de naissance'
      } else if (new Date(formData.birthDate) >= new Date()) {
        newErrors.birthDate = 'La date de naissance doit être antérieure à aujourd\'hui'
      } else if (!isAtLeastAge(formData.birthDate, MIN_USER_AGE)) {
        newErrors.birthDate = `Le site est réservé aux personnes d'au moins ${MIN_USER_AGE} ans`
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
      const hasSpecial = /[!@#$%^&*(),.?":{}|<>_\-\/\\]/.test(pwd)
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
        newErrors.acceptTerms = 'Veuillez accepter les conditions d\'utilisation pour finaliser votre inscription'
      }
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { register, startGoogleLogin } = useAuth()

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
            role: 'client'
          })
          setShowSuccess(true)
        } catch (err) {
          setApiError(err.message || 'Erreur lors de l\'inscription. Veuillez réessayer.')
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
    setFormData(prev => ({
      ...prev,
      department,
      commune: '' // Reset commune when department changes
    }))
    setErrors(prev => ({ ...prev, department: '', commune: '' }))
  }

  const handleCommuneChange = (e) => {
    const commune = e.target.value
    setFormData(prev => ({ ...prev, commune }))
    setErrors(prev => ({ ...prev, commune: '' }))
  }

  const getSelectedDepartment = () => {
    return beninData.departments.find(dept => dept.name === formData.department)
  }

  const getCommunes = () => {
    const selectedDept = getSelectedDepartment()
    return selectedDept ? Array.from(new Set(selectedDept.communes)) : []
  }

  const progress = (step / totalSteps) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-orange-50 to-white flex items-center justify-center p-4">
      <TermsModal
        open={showTerms}
        onClose={() => setShowTerms(false)}
        onAccept={() => { setFormData(prev => ({ ...prev, acceptTerms: true })); setErrors(prev => ({ ...prev, acceptTerms: '' })) }}
      />
      <div className="w-full max-w-lg">
        {/* Back Button */}
        <div className="mb-4">
          <Link 
            to="/" 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors group px-3 py-1.5 rounded-xl hover:bg-slate-100/80 -ml-2"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:-translate-x-0.5 group-hover:text-slate-800 transition-all" />
            <span>Retour à l'accueil</span>
          </Link>
        </div>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 group">
            <img src={logoImg} alt="GoRéparr Logo" className="h-12 w-auto object-contain group-hover:scale-105 transition-transform" />
            <span className="text-2xl font-extrabold text-[#1E3A5F]">
              Go<span className="text-orange-500">Réparr</span>
            </span>
          </Link>
        </div>
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-600">Étape {step} sur {totalSteps}</span>
            <span className="text-sm font-medium text-[#F97316]">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#F97316] to-orange-600 transition-all duration-500 ease-out rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Step Indicators */}
        <div className="flex justify-between mb-8">
          {[1, 2, 3, 4].map((stepNum) => (
            <div key={stepNum} className="flex items-center">
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all duration-300
                ${stepNum === step 
                  ? 'bg-gradient-to-r from-[#F97316] to-orange-600 text-white shadow-lg shadow-orange-500/30 scale-110' 
                  : stepNum < step 
                  ? 'bg-[#1E3A5F] text-white' 
                  : 'bg-gray-200 text-gray-500'
                }
              `}>
                {stepNum < step ? <CheckCircle className="w-5 h-5" /> : stepNum}
              </div>
              {stepNum < 4 && (
                <div className={`
                  w-12 h-1 mx-2 rounded-full transition-all duration-300
                  ${stepNum < step ? 'bg-[#1E3A5F]' : 'bg-gray-200'}
                `} />
              )}
            </div>
          ))}
        </div>

        {/* Success Message */}
        {showSuccess && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#F97316]/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#1E3A5F]/10 rounded-full blur-3xl" />
              
              <div className="relative z-10 text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30 animate-bounce">
                  <Check className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-3xl font-bold text-[#1E3A5F] mb-3">Inscription réussie !</h2>
                <p className="text-gray-600 text-base mb-6">Bienvenue sur GoRéparr ! Votre compte a été créé avec succès.</p>
                
                <div className="p-4 bg-orange-50 border border-orange-200 rounded-2xl flex items-center justify-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center text-sm shadow">
                    {countdown}
                  </div>
                  <span className="text-sm font-semibold text-[#1E3A5F]">
                    Redirection vers votre espace client dans {countdown} seconde{countdown > 1 ? 's' : ''}...
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {!showSuccess && (
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#F97316]/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#1E3A5F]/10 rounded-full blur-3xl" />

          <div className="relative z-10">
            {/* Global API Error Alert */}
            {apiError && (
              <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2.5 animate-in fade-in duration-200">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>{apiError}</span>
              </div>
            )}

            {/* Step 1: Nom & Prénom */}
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#F97316] to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-[#1E3A5F]">Votre identité</h2>
                    <p className="text-gray-600 text-sm">Renseignez votre nom et votre prénom</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom *
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={formData.lastName}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, lastName: e.target.value }))
                        setErrors(prev => ({ ...prev, lastName: '' }))
                      }}
                      placeholder="Ex: Kpodé"
                      className={`
                        w-full px-4 py-3 rounded-xl border-2 transition-all duration-300
                        ${errors.lastName 
                          ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                          : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                        }
                        focus:outline-none focus:ring-2
                      `}
                    />
                    {errors.lastName && (
                      <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Prénom *
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={formData.firstName}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, firstName: e.target.value }))
                        setErrors(prev => ({ ...prev, firstName: '' }))
                      }}
                      placeholder="Ex: Jean"
                      className={`
                        w-full px-4 py-3 rounded-xl border-2 transition-all duration-300
                        ${errors.firstName 
                          ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                          : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                        }
                        focus:outline-none focus:ring-2
                      `}
                    />
                    {errors.firstName && (
                      <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>
                    )}
                  </div>

                  <div className="min-w-0 overflow-hidden">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Date de naissance * (18 ans minimum)
                    </label>
                    <input
                      type="date"
                      max={getMaxAdultBirthDate(MIN_USER_AGE)}
                      value={formData.birthDate}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, birthDate: e.target.value }))
                        setErrors(prev => ({ ...prev, birthDate: '' }))
                      }}
                      className={`
                        block w-full min-w-0 max-w-full box-border appearance-none px-3.5 py-3 rounded-xl border-2 transition-all duration-300 text-sm
                        ${errors.birthDate 
                          ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                          : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                        }
                        focus:outline-none focus:ring-2
                      `}
                    />
                    {errors.birthDate && (
                      <p className="text-red-500 text-sm mt-1">{errors.birthDate}</p>
                    )}
                  </div>

                  <div className="pt-2">
                    <div className="relative flex py-2 items-center">
                      <div className="flex-grow border-t border-gray-200" />
                      <span className="shrink mx-3 text-xs font-semibold text-gray-400">ou</span>
                      <div className="flex-grow border-t border-gray-200" />
                    </div>
                    <button
                      type="button"
                      onClick={startGoogleLogin}
                      className="w-full py-3 px-4 rounded-xl border-2 border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-bold text-sm flex items-center justify-center gap-2.5 transition-colors"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                        <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                      </svg>
                      <span>Continuer avec Google</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Phone, Email, Password */}
            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#F97316] to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                    <Phone className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-[#1E3A5F]">Vos coordonnées</h2>
                    <p className="text-gray-600 text-sm">Entrez vos informations de contact</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Numéro de téléphone *
                    </label>
                    <div className="flex">
                      <div className="flex items-center px-4 py-3 bg-gray-100 border-2 border-r-0 border-gray-200 rounded-l-xl text-[#1E3A5F] font-semibold">
                        +229
                      </div>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => {
                          const value = e.target.value.replace(/[^0-9\s]/g, '')
                          setFormData(prev => ({ ...prev, phone: value }))
                          setErrors(prev => ({ ...prev, phone: '' }))
                        }}
                        placeholder="01 00 00 00 00"
                        className={`
                          flex-1 px-4 py-3 rounded-r-xl border-2 transition-all duration-300
                          ${errors.phone 
                            ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                            : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                          }
                          focus:outline-none focus:ring-2
                        `}
                      />
                    </div>
                    {errors.phone && (
                      <p className="text-red-500 text-sm mt-1">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, email: e.target.value }))
                        setErrors(prev => ({ ...prev, email: '' }))
                      }}
                      placeholder="exemple@email.com"
                      className={`
                        w-full px-4 py-3 rounded-xl border-2 transition-all duration-300
                        ${errors.email 
                          ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                          : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                        }
                        focus:outline-none focus:ring-2
                      `}
                    />
                    {errors.email && (
                      <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mot de passe *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={formData.password}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, password: e.target.value }))
                          setErrors(prev => ({ ...prev, password: '' }))
                        }}
                        placeholder="••••••••"
                        className={`
                          w-full pr-12 px-4 py-3 rounded-xl border-2 transition-all duration-300
                          ${errors.password 
                            ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                            : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                          }
                          focus:outline-none focus:ring-2
                        `}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {/* Password Strength Real-time Checklist & Visual Gauge */}
                    {formData.password && (() => {
                      const score = [
                        formData.password.length >= 8,
                        /\d/.test(formData.password),
                        /[A-Z]/.test(formData.password),
                        /[!@#$%^&*(),.?":{}|<>_\-\/\\]/.test(formData.password)
                      ].filter(Boolean).length

                      const getStrengthLabel = () => {
                        if (score <= 1) return { label: 'Faible', color: 'bg-red-500', textColor: 'text-red-600', width: 'w-1/4' }
                        if (score === 2) return { label: 'Moyen', color: 'bg-amber-500', textColor: 'text-amber-600', width: 'w-2/4' }
                        if (score === 3) return { label: 'Bon', color: 'bg-blue-500', textColor: 'text-blue-600', width: 'w-3/4' }
                        return { label: 'Très robuste', color: 'bg-emerald-500', textColor: 'text-emerald-600', width: 'w-full' }
                      }

                      const strength = getStrengthLabel()

                      return (
                        <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                          {/* Visual Progress Bar */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-slate-600">Sécurité du mot de passe :</span>
                              <span className={`${strength.textColor} font-extrabold`}>{strength.label} ({score}/4)</span>
                            </div>
                            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div className={`h-full ${strength.color} ${strength.width} transition-all duration-300 rounded-full`} />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 text-xs font-medium pt-1 border-t border-slate-200/60">
                            <div className={`flex items-center gap-1.5 ${formData.password.length >= 8 ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                              <span>{formData.password.length >= 8 ? '✓' : '○'}</span>
                              <span>Au moins 8 caractères</span>
                            </div>
                            <div className={`flex items-center gap-1.5 ${/\d/.test(formData.password) ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                              <span>{/\d/.test(formData.password) ? '✓' : '○'}</span>
                              <span>Au moins 1 chiffre (0-9)</span>
                            </div>
                            <div className={`flex items-center gap-1.5 ${/[A-Z]/.test(formData.password) ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                              <span>{/[A-Z]/.test(formData.password) ? '✓' : '○'}</span>
                              <span>Au moins 1 majuscule (A-Z)</span>
                            </div>
                            <div className={`flex items-center gap-1.5 ${/[!@#$%^&*(),.?":{}|<>_\-\/\\]/.test(formData.password) ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                              <span>{/[!@#$%^&*(),.?":{}|<>_\-\/\\]/.test(formData.password) ? '✓' : '○'}</span>
                              <span>1 caractère spécial (@#$%)</span>
                            </div>
                          </div>
                        </div>
                      )
                    })()}
                    {errors.password && (
                      <p className="text-red-500 text-sm mt-1">{errors.password}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirmer le mot de passe *
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={formData.confirmPassword}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))
                          setErrors(prev => ({ ...prev, confirmPassword: '' }))
                        }}
                        placeholder="••••••••"
                        className={`
                          w-full pr-12 px-4 py-3 rounded-xl border-2 transition-all duration-300
                          ${errors.confirmPassword 
                            ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                            : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                          }
                          focus:outline-none focus:ring-2
                        `}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Location */}
            {step === 3 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#F97316] to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-[#1E3A5F]">Votre localisation</h2>
                    <p className="text-gray-600 text-sm">Sélectionnez votre département et commune</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Département *
                    </label>
                    <select
                      value={formData.department}
                      onChange={handleDepartmentChange}
                      className={`
                        w-full px-4 py-3 rounded-xl border-2 transition-all duration-300 appearance-none cursor-pointer
                        ${errors.department 
                          ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                          : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                        }
                        focus:outline-none focus:ring-2 bg-white
                      `}
                    >
                      <option value="">Sélectionnez un département</option>
                      {beninData.departments.map((dept) => (
                        <option key={dept.name} value={dept.name}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                    {errors.department && (
                      <p className="text-red-500 text-sm mt-1">{errors.department}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Commune *
                    </label>
                    <select
                      value={formData.commune}
                      onChange={handleCommuneChange}
                      disabled={!formData.department}
                      className={`
                        w-full px-4 py-3 rounded-xl border-2 transition-all duration-300 appearance-none cursor-pointer
                        ${!formData.department 
                          ? 'bg-gray-100 cursor-not-allowed border-gray-200' 
                          : errors.commune 
                          ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                          : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20 bg-white'
                        }
                        focus:outline-none focus:ring-2
                      `}
                    >
                      <option value="">
                        {formData.department ? 'Sélectionnez une commune' : 'Sélectionnez d\'abord un département'}
                      </option>
                      {getCommunes().map((commune) => (
                        <option key={commune} value={commune}>
                          {commune}
                        </option>
                      ))}
                    </select>
                    {errors.commune && (
                      <p className="text-red-500 text-sm mt-1">{errors.commune}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Summary */}
            {step === 4 && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#F97316] to-orange-600 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/30">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-[#1E3A5F]">Récapitulatif</h2>
                    <p className="text-gray-600 text-sm">Vérifiez vos informations</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-1">Nom & Prénom</p>
                    <p className="font-semibold text-[#1E3A5F]">{formData.lastName} {formData.firstName}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-1">Téléphone</p>
                    <p className="font-semibold text-[#1E3A5F]">+229 {formData.phone}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-1">Email</p>
                    <p className="font-semibold text-[#1E3A5F]">{formData.email}</p>
                  </div>
                  {formData.birthDate && (
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-sm text-gray-500 mb-1">Date de naissance</p>
                      <p className="font-semibold text-[#1E3A5F]">{formData.birthDate}</p>
                    </div>
                  )}
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <p className="text-sm text-gray-500 mb-1">Localisation</p>
                    <p className="font-semibold text-[#1E3A5F]">{formData.department}, {formData.commune}</p>
                  </div>

                  {/* Case à cocher des conditions d'utilisation */}
                  <div className="pt-2">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.acceptTerms}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, acceptTerms: e.target.checked }))
                          setErrors(prev => ({ ...prev, acceptTerms: '' }))
                        }}
                        className={`w-4 h-4 mt-0.5 rounded border-gray-300 text-[#F97316] focus:ring-[#F97316] transition-colors cursor-pointer ${
                          errors.acceptTerms ? 'border-red-500' : ''
                        }`}
                      />
                      <span className="text-xs sm:text-sm text-gray-600 select-none leading-relaxed">
                        J'ai lu et j'accepte les <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowTerms(true) }} className="text-[#F97316] font-semibold hover:underline">conditions générales d'utilisation</button> et la politique de confidentialité de GoRéparr *
                      </span>
                    </label>
                    {errors.acceptTerms && (
                      <p className="text-red-500 text-xs mt-1.5 ml-6 font-medium">{errors.acceptTerms}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-4 mt-8">
              {step > 1 && (
                <button
                  onClick={handleBack}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 border-[#1E3A5F] text-[#1E3A5F] font-semibold hover:bg-[#1E3A5F] hover:text-white transition-all duration-300"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Retour
                </button>
              )}
              <button
                onClick={handleNext}
                disabled={isSubmitting}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#F97316] to-orange-600 text-white font-semibold shadow-lg shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 hover:scale-105 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {isSubmitting ? (
                  <span>Inscription en cours...</span>
                ) : (
                  <>
                    <span>{step === totalSteps ? 'Terminer' : 'Continuer'}</span>
                    {step < totalSteps && <ArrowRight className="w-5 h-5" />}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
        )}

        {/* Footer */}
        <p className="text-center text-gray-500 text-sm mt-6">
          En continuant, vous acceptez nos conditions d'utilisation
        </p>
        
        {/* Login Link */}
        {!showSuccess && (
          <p className="text-center text-gray-600 text-sm mt-4">
            Vous avez déjà un compte ?{' '}
            <Link to="/login" className="text-[#F97316] font-semibold hover:underline">
              Se connecter
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
