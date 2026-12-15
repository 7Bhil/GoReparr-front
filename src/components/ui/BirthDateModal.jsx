import { useState } from 'react'
import { Calendar, AlertCircle, Loader2, Check, ShieldAlert, LogOut } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { getMaxAdultBirthDate, isAtLeastAge, MIN_USER_AGE } from '@/utils/age'

export default function BirthDateModal() {
  const { user, updateBirthDate, logout } = useAuth()
  const [birthDate, setBirthDate] = useState('')
  const [confirmedAdult, setConfirmedAdult] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  if (!user) {
    return null
  }

  const hasBirthDate = Boolean(user.birth_date)
  const isUnderageProfile = hasBirthDate && !isAtLeastAge(user.birth_date, MIN_USER_AGE)

  if (hasBirthDate && !isUnderageProfile) {
    return null
  }

  const maxAdultDate = getMaxAdultBirthDate(MIN_USER_AGE)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!birthDate) {
      setError('Veuillez renseigner votre date de naissance.')
      return
    }

    if (new Date(birthDate) >= new Date()) {
      setError("La date de naissance doit être antérieure à aujourd'hui.")
      return
    }

    if (!isAtLeastAge(birthDate, MIN_USER_AGE)) {
      setError(`Accès réservé aux personnes âgées d'au moins ${MIN_USER_AGE} ans.`)
      return
    }

    if (!confirmedAdult) {
      setError(`Veuillez confirmer que vous avez au moins ${MIN_USER_AGE} ans.`)
      return
    }

    setLoading(true)
    try {
      await updateBirthDate(birthDate)
      setSuccess(true)
    } catch (err) {
      setError(err?.data?.message || err?.message || "Une erreur est survenue lors de l'enregistrement.")
    } finally {
      setLoading(false)
    }
  }

  if (isUnderageProfile) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-8 border border-red-200 text-center space-y-5"
        >
          <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold font-heading text-[#0E3864]">
            Accès restreint (-{MIN_USER_AGE} ans)
          </h3>
          <p className="text-sm text-gray-600 font-sans leading-relaxed">
            La plateforme GoRéparr est strictement réservée aux utilisateurs majeurs ({MIN_USER_AGE} ans et plus).
          </p>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Se déconnecter</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-300"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-8 border border-gray-100 relative overflow-hidden animate-in zoom-in-95 duration-200"
      >
        <div className="relative z-10">
          <div className="w-14 h-14 bg-gradient-to-br from-[#FD6D00] to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-orange-500/20 text-white">
            <Calendar className="w-7 h-7" />
          </div>

          <h3 className="text-xl sm:text-2xl font-bold font-heading text-center text-[#0E3864] mb-2">
            Vérification d&apos;âge obligatoire
          </h3>
          <p className="text-gray-600 text-sm text-center mb-6 font-sans">
            Bonjour <strong>{user.name}</strong> ! L&apos;accès à GoRéparr est réservé aux personnes d&apos;au moins {MIN_USER_AGE} ans. Veuillez renseigner et confirmer votre date de naissance.
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-600 text-sm font-sans">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-center gap-2 text-emerald-700 font-semibold text-sm">
              <Check className="w-5 h-5" />
              <span>Enregistré avec succès !</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 font-sans">
              <div className="min-w-0 overflow-hidden">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Date de naissance ({MIN_USER_AGE} ans minimum) <span className="text-[#FD6D00]">*</span>
                </label>
                <input
                  type="date"
                  max={maxAdultDate}
                  value={birthDate}
                  onChange={(e) => {
                    setBirthDate(e.target.value)
                    setError('')
                  }}
                  required
                  className="block w-full min-w-0 max-w-full box-border appearance-none px-3.5 py-3 rounded-xl border-2 border-gray-200 focus:border-[#FD6D00] focus:ring-[#FD6D00]/20 focus:outline-none transition-all text-gray-800 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedAdult}
                  onChange={(e) => {
                    setConfirmedAdult(e.target.checked)
                    setError('')
                  }}
                  required
                  className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#FD6D00] focus:ring-[#FD6D00]"
                />
                <span>Je confirme sur l&apos;honneur avoir au moins {MIN_USER_AGE} ans.</span>
              </label>

              <button
                type="submit"
                disabled={loading || !birthDate || !confirmedAdult}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-[#FD6D00] to-orange-600 hover:from-orange-600 hover:to-[#FD6D00] text-white font-semibold rounded-xl shadow-lg shadow-orange-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Enregistrement...</span>
                  </>
                ) : (
                  <span>Confirmer et continuer</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
