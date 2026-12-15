import { useState, useEffect } from 'react'
import { Mail, Lock, ArrowRight, Eye, EyeOff, Loader2, ShieldAlert, Clock } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDefaultRouteForUser } from '@/auth/permissions'

const LOGIN_RATE_LIMIT_KEY = 'goreparr_login_rate_limit'
export const MAX_LOGIN_ATTEMPTS = 5
export const LOGIN_COOLDOWN_MS = 5 * 60 * 1000

function readLoginRateLimit() {
  try {
    const raw = localStorage.getItem(LOGIN_RATE_LIMIT_KEY)
    if (!raw) return { attempts: 0, lockedUntil: 0 }
    const parsed = JSON.parse(raw)
    return {
      attempts: Number(parsed?.attempts) || 0,
      lockedUntil: Number(parsed?.lockedUntil) || 0,
    }
  } catch {
    return { attempts: 0, lockedUntil: 0 }
  }
}

function writeLoginRateLimit(state) {
  try {
    localStorage.setItem(LOGIN_RATE_LIMIT_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors
  }
}

function clearLoginRateLimit() {
  try {
    localStorage.removeItem(LOGIN_RATE_LIMIT_KEY)
  } catch {
    // Ignore storage errors
  }
}

function formatCooldown(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

function classifyLoginError(err) {
  if (!err) {
    return {
      kind: 'credentials',
      message: 'Identifiants incorrects. Veuillez vérifier votre saisie et réessayer.',
    }
  }
  if (err.status === 429) {
    return {
      kind: 'rate_limit',
      message:
        'Trop de tentatives de connexion. Par sécurité, veuillez patienter 5 minutes avant de réessayer.',
    }
  }
  if (err.isNetworkError || err.isTimeout || !err.status || err.status >= 500) {
    return {
      kind: 'unavailable',
      message:
        'Service temporairement indisponible ou connexion impossible. Vos informations ont été conservées, veuillez réessayer dans quelques instants.',
    }
  }
  return {
    kind: 'credentials',
    message:
      err.message && !/401|unauthorized/i.test(err.message)
        ? err.message
        : 'Email, téléphone ou mot de passe incorrect. Vérifiez vos identifiants.',
  }
}

export default function LoginFormCard({ onSwitchToSignup, idPrefix = 'login' }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [errorKind, setErrorKind] = useState('credentials')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [attemptsCount, setAttemptsCount] = useState(() => readLoginRateLimit().attempts)
  const [lockedUntil, setLockedUntil] = useState(() => readLoginRateLimit().lockedUntil)
  const [nowTick, setNowTick] = useState(() => Date.now())

  const { login } = useAuth()
  const navigate = useNavigate()

  const remainingCooldownMs = Math.max(0, lockedUntil - nowTick)
  const isLocked = remainingCooldownMs > 0

  useEffect(() => {
    if (lockedUntil <= Date.now()) {
      if (lockedUntil > 0) {
        clearLoginRateLimit()
        setLockedUntil(0)
        setAttemptsCount(0)
      }
      return undefined
    }
    setNowTick(Date.now())
    const timer = setInterval(() => {
      const current = Date.now()
      setNowTick(current)
      if (current >= lockedUntil) {
        clearLoginRateLimit()
        setLockedUntil(0)
        setAttemptsCount(0)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [lockedUntil])

  const validateForm = () => {
    const newErrors = {}

    if (!formData.email.trim()) {
      newErrors.email = 'Veuillez entrer votre email ou téléphone'
    } else if (formData.email.trim().length > 100) {
      newErrors.email = 'Maximum 100 caractères autorisés'
    }

    if (!formData.password) {
      newErrors.password = 'Veuillez entrer votre mot de passe'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isLocked) return
    setApiError('')
    if (validateForm()) {
      setIsSubmitting(true)
      try {
        const res = await login(formData.email.trim(), formData.password)
        clearLoginRateLimit()
        setAttemptsCount(0)
        setLockedUntil(0)
        const verifiedUser = res?.user || res?.data?.user || null
        navigate(getDefaultRouteForUser(verifiedUser), { replace: true })
      } catch (err) {
        const classified = classifyLoginError(err)
        setErrorKind(classified.kind)
        setApiError(classified.message)

        if (classified.kind === 'credentials' || classified.kind === 'rate_limit') {
          const nextAttempts =
            classified.kind === 'rate_limit' ? MAX_LOGIN_ATTEMPTS : attemptsCount + 1
          if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
            const nextLock = Date.now() + LOGIN_COOLDOWN_MS
            setAttemptsCount(MAX_LOGIN_ATTEMPTS)
            setLockedUntil(nextLock)
            setNowTick(Date.now())
            writeLoginRateLimit({ attempts: MAX_LOGIN_ATTEMPTS, lockedUntil: nextLock })
          } else {
            setAttemptsCount(nextAttempts)
            writeLoginRateLimit({ attempts: nextAttempts, lockedUntil: 0 })
          }
        }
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

      {isLocked && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs sm:text-sm font-semibold space-y-1.5"
        >
          <div className="flex items-center gap-2 font-extrabold">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Trop de tentatives échouées (sécurité anti-intrusion)</span>
          </div>
          <p className="text-xs leading-relaxed">
            Par mesure de sécurité après {MAX_LOGIN_ATTEMPTS} tentatives, veuillez patienter{' '}
            <strong className="font-mono tabular-nums">{formatCooldown(remainingCooldownMs)}</strong>{' '}
            avant de réessayer.
          </p>
        </div>
      )}

      {!isLocked && apiError && (
        <div
          role="alert"
          className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm font-semibold space-y-1 ${
            errorKind === 'unavailable'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <p>{apiError}</p>
          {errorKind === 'credentials' && attemptsCount > 0 && attemptsCount < MAX_LOGIN_ATTEMPTS && (
            <p className="text-[11px] opacity-85 flex items-center gap-1 tabular-nums">
              <Clock className="w-3 h-3 shrink-0" />
              <span>
                Il vous reste {MAX_LOGIN_ATTEMPTS - attemptsCount} essai(s) avant une pause de sécurité de 5 minutes.
              </span>
            </p>
          )}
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
              maxLength={100}
              value={formData.email}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, email: e.target.value }))
                setErrors((prev) => ({ ...prev, email: '' }))
                setApiError('')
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
              maxLength={72}
              value={formData.password}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, password: e.target.value }))
                setErrors((prev) => ({ ...prev, password: '' }))
                setApiError('')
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
          disabled={isSubmitting || isLocked}
          className="group w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-sm transition-colors shadow-sm disabled:opacity-60 disabled:cursor-not-allowed font-heading"
        >
          {isLocked ? (
            <span className="tabular-nums">Réessayer dans {formatCooldown(remainingCooldownMs)}</span>
          ) : isSubmitting ? (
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
