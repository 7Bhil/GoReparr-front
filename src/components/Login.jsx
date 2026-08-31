import { useState, useEffect } from 'react'
import { Mail, Lock, ArrowRight, User, Eye, EyeOff, Loader2, Server } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import logoImg from '@/assets/logo sans bg.png'

export default function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isServerWaking, setIsServerWaking] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  
  const { login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const handleWaking = (e) => {
      setIsServerWaking(!!e.detail?.isWaking)
    }
    window.addEventListener('goreparr:server-waking', handleWaking)
    return () => window.removeEventListener('goreparr:server-waking', handleWaking)
  }, [])

  const validateForm = () => {
    const newErrors = {}
    
    if (!formData.email.trim()) {
      newErrors.email = 'Veuillez entrer votre email ou numéro de téléphone'
    }
    
    if (!formData.password) {
      newErrors.password = 'Veuillez entrer votre mot de passe'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    if (validateForm()) {
      setIsSubmitting(true)
      try {
        const res = await login(formData.email.trim(), formData.password)
        const user = res?.user || res?.data?.user
        const role = user?.role || (formData.email === 'admin' ? 'admin' : 'client')
        
        if (role === 'admin') {
          navigate('/go')
        } else {
          navigate('/dashboard')
        }
      } catch (err) {
        setApiError(err.message || 'Identifiants incorrects. Veuillez réessayer.')
      } finally {
        setIsSubmitting(false)
        setIsServerWaking(false)
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-orange-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#F97316]/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#1E3A5F]/10 rounded-full blur-3xl" />
          
          <div className="relative z-10">
            {/* Header */}
            <div className="text-center mb-8">
              <img src={logoImg} alt="GoRéparr Logo" className="w-16 h-16 object-contain mx-auto mb-4" />
              <h1 className="text-3xl font-bold text-[#1E3A5F] mb-2">Connexion</h1>
              <p className="text-gray-600">Connectez-vous à votre compte GoRéparr</p>
            </div>

            {/* Form */}
            {apiError && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                {apiError}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Identifiant / Email / Téléphone *
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, email: e.target.value }))
                      setErrors(prev => ({ ...prev, email: '' }))
                    }}
                    placeholder="email@exemple.com ou téléphone"
                    className={`
                      w-full pl-12 pr-4 py-3 rounded-xl border-2 transition-all duration-300
                      ${errors.email 
                        ? 'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500' 
                        : 'border-gray-200 focus:border-[#F97316] focus:ring-[#F97316]/20'
                      }
                      focus:outline-none focus:ring-2
                    `}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mot de passe *
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, password: e.target.value }))
                      setErrors(prev => ({ ...prev, password: '' }))
                    }}
                    placeholder="••••••••"
                    className={`
                      w-full pl-12 pr-12 py-3 rounded-xl border-2 transition-all duration-300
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
                {errors.password && (
                  <p className="text-red-500 text-sm mt-1">{errors.password}</p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#F97316] focus:ring-[#F97316]" />
                  <span className="text-sm text-gray-600">Se souvenir de moi</span>
                </label>
                <Link to="/forgot-password" className="text-sm text-[#F97316] font-semibold hover:underline">
                  Mot de passe oublié ?
                </Link>
              </div>

              {(isSubmitting || isServerWaking) && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-semibold flex items-center gap-3 animate-pulse">
                  <Server className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>
                    {isServerWaking 
                      ? "Connexion en cours... Le serveur Render sort de sa veille automatique. Cela prend environ 15 à 30 secondes..."
                      : "Vérification des identifiants en cours..."}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-white font-semibold shadow-lg transition-all duration-300 ${
                  isSubmitting 
                    ? 'bg-orange-400 cursor-not-allowed opacity-80' 
                    : 'bg-gradient-to-r from-[#F97316] to-orange-600 shadow-orange-500/30 hover:shadow-xl hover:shadow-orange-500/40 hover:scale-105'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Connexion en cours...</span>
                  </>
                ) : (
                  <>
                    <span>Se connecter</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>

            {/* Signup Link */}
            <p className="text-center text-gray-600 text-sm mt-6">
              Vous n'avez pas de compte ?{' '}
              <Link to="/signup" className="text-[#F97316] font-semibold hover:underline">
                S'inscrire
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-500 text-sm mt-6">
          En continuant, vous acceptez nos conditions d'utilisation
        </p>
      </div>
    </div>
  )
}
