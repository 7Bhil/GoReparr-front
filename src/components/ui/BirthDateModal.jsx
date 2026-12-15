import { useState } from 'react'
import { Calendar, AlertCircle, Loader2, Check } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { getMaxAdultBirthDate, isAdultBirthDate } from '@/utils/age'

export default function BirthDateModal() {
  const { user, updateBirthDate } = useAuth()
  const [birthDate, setBirthDate] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  // Ne pas afficher la modal si pas d'utilisateur connecté ou s'il a déjà une date de naissance
  if (!user || user.birth_date) {
    return null
  }

  const maxAdultDate = getMaxAdultBirthDate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!birthDate) {
      setError('Veuillez renseigner votre date de naissance.')
      return
    }

    if (!isAdultBirthDate(birthDate)) {
      setError('Accès réservé aux personnes majeures (18 ans révolus - conformité APDP Bénin).')
      return
    }

    setLoading(true)
    try {
      await updateBirthDate(birthDate)
      setSuccess(true)
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Une erreur est survenue lors de l\'enregistrement.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-8 border border-gray-100 relative overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#FD6D00]/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#0E3864]/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="w-14 h-14 bg-gradient-to-br from-[#FD6D00] to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-orange-500/20 text-white">
            <Calendar className="w-7 h-7" />
          </div>

          <h3 className="text-xl sm:text-2xl font-bold font-heading text-center text-[#0E3864] mb-2">
            Complétez votre profil
          </h3>
          <p className="text-gray-600 text-sm text-center mb-6 font-sans">
            Bonjour <strong>{user.name}</strong> ! Pour assurer la conformité et la sécurité de votre compte sur GoRéparr, veuillez indiquer votre date de naissance.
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Date de naissance <span className="text-[#FD6D00]">*</span>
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
                  className="w-full min-w-0 max-w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-[#FD6D00] focus:ring-[#FD6D00]/20 focus:outline-none transition-all text-gray-800"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !birthDate}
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
