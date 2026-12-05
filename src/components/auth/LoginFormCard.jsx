import { useState } from 'react'
import { Mail, Lock, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDefaultRouteForUser } from '@/auth/permissions'

export default function LoginFormCard({ onSwitchToSignup, idPrefix = 'login' }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const { login } = useAuth()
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
        const verifiedUser = res?.user || res?.data?.user || null
        navigate(getDefaultRouteForUser(verifiedUser), { replace: true })
      } catch (err) {
        setApiError(err.message || 'Identifiants incorrects. Veuillez réessayer.')
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  return (
    <div className="bg-white rounded-3xl shadow-editorial-md border border-[#DCE5EF] border-t-4 border-t-[#FD6D00] p-6 sm:p-8">
      <div className="mb-7 space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-black text-[#0E3864] tracking-tight font-heading">
          Connexion
        </h1>
        <p className="text-sm text-[#4A5D75] font-medium">
          Accédez à votre espace client, artisan ou entreprise.
        </p>
      </div>

      {apiError && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold"
        >
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-2 font-heading"
          >
            Email ou téléphone *
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64768C]" />
            <input
              id={`${idPrefix}-email`}
              type="text"
              value={formData.email}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, email: e.target.value }))
                setErrors((prev) => ({ ...prev, email: '' }))
              }}
              placeholder="ex: nom@email.com ou 01XXXXXXXX"
              className={`w-full pl-11 pr-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                errors.email
                  ? 'border-red-500 bg-red-50/40 focus:border-red-500'
                  : 'border-[#DCE5EF] bg-[#F7F9FC] focus:bg-white focus:border-[#FD6D00]'
              } focus:outline-none`}
            />
          </div>
          {errors.email && (
            <p className="text-red-600 text-xs font-semibold mt-1.5">{errors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-password`}
            className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-2 font-heading"
          >
            Mot de passe *
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64768C]" />
            <input
              id={`${idPrefix}-password`}
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, password: e.target.value }))
                setErrors((prev) => ({ ...prev, password: '' }))
              }}
              placeholder="••••••••"
              className={`w-full pl-11 pr-11 py-3 rounded-xl border text-sm font-medium transition-colors ${
                errors.password
                  ? 'border-red-500 bg-red-50/40 focus:border-red-500'
                  : 'border-[#DCE5EF] bg-[#F7F9FC] focus:bg-white focus:border-[#FD6D00]'
              } focus:outline-none`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64768C] hover:text-[#0E3864] transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-red-600 text-xs font-semibold mt-1.5">{errors.password}</p>
          )}
        </div>

        <div className="flex items-center justify-between text-xs sm:text-sm">
          <label className="flex items-center gap-2 cursor-pointer text-[#4A5D75] font-medium">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-[#DCE5EF] text-[#FD6D00] focus:ring-[#FD6D00]"
            />
            <span>Se souvenir de moi</span>
          </label>
          <Link to="/forgot-password" className="text-[#FD6D00] font-bold hover:underline">
            Mot de passe oublié ?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="group w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-sm transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed font-heading"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Connexion en cours...</span>
            </>
          ) : (
            <>
              <span>Se connecter</span>
              <ArrowRight className="w-4 h-4 gp-anim-arrow" />
            </>
          )}
        </button>
      </form>

      <p className="text-center text-[#4A5D75] text-sm font-medium mt-6 pt-6 border-t border-[#EEF2F7]">
        Pas encore de compte ?{' '}
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="text-[#0E3864] hover:text-[#FD6D00] font-extrabold underline-offset-4 hover:underline font-heading transition-colors"
        >
          Créer un compte
        </button>
      </p>
    </div>
  )
}
