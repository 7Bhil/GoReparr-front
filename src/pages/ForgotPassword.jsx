import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'
import { api } from '@/services/api'
import logoImg from '@/assets/LOGO8.png'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (!email.trim()) {
      setErrorMessage('Veuillez renseigner votre adresse email.')
      return
    }

    setIsSubmitting(true)

    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() })
      setSuccessMessage(res.message || 'Si cette adresse correspond à un compte, un email contenant les instructions a été envoyé.')
    } catch (err) {
      setErrorMessage(err.message || 'Impossible d\'envoyer l\'email de réinitialisation. Veuillez réessayer.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-orange-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#F97316]/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#0E3864]/10 rounded-full blur-3xl" />

          <div className="relative z-10">
            {/* Header */}
            <div className="text-center mb-6">
              <Link to="/" className="inline-block">
                <img src={logoImg} alt="GoRéparr Logo" className="w-16 h-16 object-contain mx-auto mb-3" />
              </Link>
              <h1 className="text-2xl font-bold text-[#0E3864] mb-2 font-heading">
                Mot de passe oublié ?
              </h1>
              <p className="text-xs text-gray-600 leading-relaxed">
                Entrez votre adresse email et nous vous enverrons un lien sécurisé pour réinitialiser votre mot de passe.
              </p>
            </div>

            {/* Success Alert */}
            {successMessage ? (
              <div className="space-y-6 text-center py-4">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                  <p className="font-bold mb-1">Email transmis avec succès !</p>
                  <p>{successMessage}</p>
                  <p className="mt-2 text-slate-500">Pensez à vérifier votre dossier spams / indésirables si vous ne le recevez pas dans les 2 minutes.</p>
                </div>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-4 rounded-xl bg-[#0E3864] text-white font-bold text-xs hover:bg-[#072442] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Retour à la page de connexion</span>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase text-gray-700 tracking-wider mb-2">
                    Votre adresse email *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        setErrorMessage('')
                      }}
                      placeholder="ex: nom@domaine.com"
                      required
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-gray-200 rounded-xl text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FD6D00]/20 focus:border-[#FD6D00] transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-white font-bold text-sm shadow-md transition-all duration-300 ${
                    isSubmitting 
                      ? 'bg-orange-400 cursor-not-allowed opacity-80' 
                      : 'bg-[#FD6D00] hover:bg-[#e06000] shadow-[#FD6D00]/20 active:scale-[0.99]'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Envoi en cours via Brevo...</span>
                    </>
                  ) : (
                    <span>Envoyer le lien de réinitialisation</span>
                  )}
                </button>

                <div className="text-center pt-2">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0E3864] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Retour à la connexion</span>
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
