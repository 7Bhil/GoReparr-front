import { useState } from 'react'
import {
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  FileText,
  Clock,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDefaultRouteForUser } from '@/auth/permissions'
import BrandMotifPattern from '@/components/ui/BrandMotifPattern'
import logoLightImg from '@/assets/logo9.png'
import logoImg from '@/assets/logo sans bg.png'

export default function Login() {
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
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col lg:flex-row font-sans text-[#0E2239]">
      {/* Left Brand Panel (Desktop) — GoRéparr Navy + subtle White Brand Motif */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[44%] relative bg-[#0E3864] text-white p-12 xl:p-16 flex-col justify-between overflow-hidden border-r-[6px] border-[#FD6D00]">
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

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="text-4xl font-black text-white leading-[1.08] tracking-[-0.025em] font-heading">
            Votre espace <span className="text-[#FD6D00]">dépannage &amp; suivi</span> au Bénin.
          </h2>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed font-medium">
            Retrouvez vos commandes en direct, téléchargez vos factures PDF certifiées et gérez vos interventions en toute sérénité.
          </p>

          <ul className="space-y-3.5 pt-2 text-sm font-semibold text-white/90">
            <li className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#FD6D00]" />
              </span>
              <span>Artisans certifiés et identité vérifiée</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-[#FD6D00]" />
              </span>
              <span>Dispatch express en moins de 30 minutes</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-[#FD6D00]" />
              </span>
              <span>Factures PDF &amp; paiements Mobile Money sécurisés</span>
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/60 font-medium">
          © 2026 GoRéparr Bénin · Cotonou, Abomey-Calavi &amp; Porto-Novo
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="flex-1 flex flex-col justify-center items-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          {/* Back link */}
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

          {/* Crisp Elevated Card */}
          <div className="bg-white rounded-3xl shadow-editorial-md border border-[#E6E0D6] border-t-4 border-t-[#FD6D00] p-6 sm:p-8">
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
                  htmlFor="login-email"
                  className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-2 font-heading"
                >
                  Email ou téléphone *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64768C]" />
                  <input
                    id="login-email"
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
                        : 'border-[#E6E0D6] bg-[#FAF8F5]/60 focus:bg-white focus:border-[#FD6D00]'
                    } focus:outline-none`}
                  />
                </div>
                {errors.email && (
                  <p className="text-red-600 text-xs font-semibold mt-1.5">{errors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-extrabold text-[#0E3864] uppercase tracking-wider mb-2 font-heading"
                >
                  Mot de passe *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64768C]" />
                  <input
                    id="login-password"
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
                        : 'border-[#E6E0D6] bg-[#FAF8F5]/60 focus:bg-white focus:border-[#FD6D00]'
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
                    className="w-4 h-4 rounded border-[#E6E0D6] text-[#FD6D00] focus:ring-[#FD6D00]"
                  />
                  <span>Se souvenir de moi</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[#FD6D00] font-bold hover:underline"
                >
                  Mot de passe oublié ?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-sm transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed font-heading"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connexion en cours...</span>
                  </>
                ) : (
                  <>
                    <span>Se connecter</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <p className="text-center text-[#4A5D75] text-sm font-medium mt-6 pt-6 border-t border-[#F2EFE9]">
              Pas encore de compte ?{' '}
              <Link to="/signup" className="text-[#0E3864] hover:text-[#FD6D00] font-extrabold underline-offset-4 hover:underline font-heading">
                Créer un compte
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
