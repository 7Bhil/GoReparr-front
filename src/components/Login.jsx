import { useState } from 'react'
import { Mail, Lock, ArrowRight, ArrowLeft, User, Eye, EyeOff, Loader2 } from 'lucide-react'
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
  const [showPassword, setShowPassword] = useState(false)
  
  const { login, startGoogleLogin } = useAuth()
  const navigate = useNavigate()

  const validateForm = () => {
    const newErrors = {}
    
    if (!formData.email.trim()) {
      newErrors.email = 'Veuillez entrer votre email ou téléphone'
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
        const user = res?.user || res?.data?.user || res
        const isDev = user?.role === 'dev' || user?.role === 'developer'
        const role = user?.role || 'client'
        
        if (isDev) {
          navigate('/dev')
        } else if (role === 'admin') {
          navigate('/go')
        } else if (role === 'moderator') {
          navigate('/moderation')
        } else if (role === 'support') {
          navigate('/service-client')
        } else if (role === 'finance') {
          navigate('/finance')
        } else if (role === 'artisan') {
          navigate('/artisan-dashboard')
        } else {
          navigate('/dashboard')
        }
      } catch (err) {
        setApiError(err.message || 'Identifiants incorrects. Veuillez réessayer.')
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-orange-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#F97316]/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#1E3A5F]/10 rounded-full blur-3xl" />

          <div className="relative z-10">
            {/* Top Navigation Row: Back Button */}
            <div className="mb-4">
              <Link 
                to="/" 
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors group px-3 py-1.5 rounded-xl hover:bg-slate-100/80 -ml-2"
              >
                <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:-translate-x-0.5 group-hover:text-slate-800 transition-all" />
                <span>Retour à l'accueil</span>
              </Link>
            </div>

            {/* Header */}
            <div className="text-center mb-8">
              <Link to="/" className="inline-block">
                <img src={logoImg} alt="GoRéparr Logo" className="w-16 h-16 object-contain mx-auto mb-4 hover:scale-105 transition-transform" />
              </Link>
              <h1 className="text-3xl font-bold text-[#1E3A5F] mb-2 font-heading">Connexion</h1>
              <p className="text-gray-600 text-sm">Connectez-vous à votre compte GoRéparr</p>
            </div>

            {/* Form */}
            {apiError && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                {apiError}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email ou Téléphone *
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
                    placeholder="ex: exemple@gmail.com ou 01XXXXXXXX"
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

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#F97316] focus:ring-[#F97316]" />
                  <span className="text-gray-600">Se souvenir de moi</span>
                </label>
                <Link to="/forgot-password" className="text-[#F97316] font-semibold hover:underline">
                  Mot de passe oublié ?
                </Link>
              </div>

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

            <div className="mt-5">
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
