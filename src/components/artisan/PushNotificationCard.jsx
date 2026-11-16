import { useState, useEffect } from 'react'
import { Bell, BellOff, CheckCircle2, AlertCircle, Loader2, Zap } from 'lucide-react'
import { registerPushNotifications, unregisterPushNotifications, getPushSubscriptionState } from '@/services/pushService'
import { useAuth } from '@/context/AuthContext'

export default function PushNotificationCard() {
  const { isArtisan } = useAuth()
  const [isSupported, setIsSupported] = useState(true)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState(null)

  useEffect(() => {
    let mounted = true
    getPushSubscriptionState().then(state => {
      if (!mounted) return
      setIsSupported(state.isSupported)
      setIsSubscribed(state.isSubscribed)
      setLoading(false)
    })
    return () => { mounted = false }
  }, [])

  const handleToggle = async () => {
    setActionLoading(true)
    setStatusMessage(null)

    if (isSubscribed) {
      const res = await unregisterPushNotifications()
      if (res.success) {
        setIsSubscribed(false)
        setStatusMessage({ type: 'info', text: 'Alertes hors-ligne désactivées.' })
      } else {
        setStatusMessage({ type: 'error', text: 'Impossible de désactiver les alertes.' })
      }
    } else {
      const res = await registerPushNotifications()
      if (res.success) {
        setIsSubscribed(true)
        setStatusMessage({
          type: 'success',
          text: isArtisan
            ? 'Alertes activées ! Vous recevrez les missions proches même écran éteint.'
            : 'Notifications activées ! Vous recevrez les mises à jour de vos interventions directement sur votre téléphone.'
        })
      } else if (res.reason === 'permission_denied') {
        setStatusMessage({ type: 'error', text: 'Autorisation refusée par le navigateur. Veuillez l’activer dans les paramètres de votre navigateur.' })
      } else if (res.reason === 'unsupported') {
        setIsSupported(false)
        setStatusMessage({ type: 'error', text: 'Notifications push non supportées sur cet appareil.' })
      } else {
        setStatusMessage({ type: 'error', text: res.error || 'Erreur lors de l’activation des alertes.' })
      }
    }

    setActionLoading(false)
    setTimeout(() => setStatusMessage(null), 5000)
  }

  if (!isSupported) {
    return null
  }

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans text-left">
      <div className="flex items-start gap-3.5">
        <div className={`p-3 rounded-2xl shrink-0 transition-colors ${
          isSubscribed 
            ? 'bg-emerald-100 text-emerald-600' 
            : 'bg-orange-100 text-[#FD6D00]'
        }`}>
          {isSubscribed ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 font-heading">
              {isArtisan ? 'Alertes de Missions sur Téléphone' : 'Notifications Téléphone en Temps Réel'}
            </h3>
            {isSubscribed && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="w-3 h-3" /> Actif
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-xl leading-relaxed">
            {isArtisan
              ? "Recevez une notification directe sur votre téléphone dès qu'un client demande une intervention dans votre secteur, même lorsque l'application est fermée depuis longtemps."
              : "Recevez une alerte sur l'écran de votre téléphone dès que votre artisan est en route, termine votre dépannage ou que le support vous répond, même application fermée."}
          </p>

          {statusMessage && (
            <div className={`mt-2 text-xs font-bold flex items-center gap-1.5 ${
              statusMessage.type === 'success' 
                ? 'text-emerald-600' 
                : statusMessage.type === 'error' 
                ? 'text-rose-600' 
                : 'text-slate-600'
            }`}>
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={handleToggle}
        disabled={loading || actionLoading}
        className={`px-5 py-2.5 rounded-2xl font-extrabold text-xs transition-all flex items-center gap-2 shrink-0 self-stretch sm:self-auto justify-center font-heading disabled:opacity-50 ${
          isSubscribed
            ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            : 'bg-[#FD6D00] hover:bg-[#E06000] text-white shadow-md shadow-[#FD6D00]/20'
        }`}
      >
        {actionLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Configuration...</span>
          </>
        ) : isSubscribed ? (
          <>
            <BellOff className="w-4 h-4" />
            <span>Désactiver</span>
          </>
        ) : (
          <>
            <Zap className="w-4 h-4" />
            <span>Activer les alertes</span>
          </>
        )}
      </button>
    </div>
  )
}
