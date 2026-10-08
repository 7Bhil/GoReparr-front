import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/services/api'
import { 
  ShieldCheck, 
  Lock, 
  KeyRound, 
  Mail, 
  User, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  ShieldAlert,
  Loader2,
  Eye,
  EyeOff
} from 'lucide-react'

export default function AdminProfile() {
  const { user } = useAuth()
  
  // Password modification state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setFeedback(null)

    if (newPassword.length < 8) {
      setFeedback({ type: 'error', message: 'Le nouveau mot de passe doit comporter au moins 8 caractères.' })
      return
    }

    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'La confirmation ne correspond pas au nouveau mot de passe.' })
      return
    }

    setIsSubmitting(true)

    try {
      const res = await api.put('/auth/password', {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword
      })

      setFeedback({ 
        type: 'success', 
        message: res.message || 'Votre mot de passe administrateur a été modifié avec succès.' 
      })
      
      // Clear inputs
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setFeedback({ 
        type: 'error', 
        message: err.message || 'Impossible de mettre à jour le mot de passe. Vérifiez votre mot de passe actuel.' 
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 text-left font-sans">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-orange-500 text-white font-black text-2xl flex items-center justify-center shadow-lg shrink-0">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AD'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white font-heading">
                  {user?.name || 'Super Administrateur'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-black uppercase border border-red-500/30">
                  Directeur Système
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 font-mono">
                {user?.email || 'admin@goreparr.bj'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center px-3.5 py-2 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 font-semibold">
            <Clock className="w-4 h-4 text-orange-400" />
            <span>Session sécurisée : <strong>Déconnexion auto 4h</strong></span>
          </div>
        </div>
      </div>

      {/* Security Feedback Banner */}
      {feedback && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-semibold animate-in fade-in duration-200 ${
          feedback.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button 
            onClick={() => setFeedback(null)} 
            className="text-slate-400 hover:text-slate-600 underline font-normal"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Main Grid: Identity Card + Password Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Admin Identity & Security Notice */}
        <div className="space-y-6 lg:col-span-1">
          
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-orange-500" /> Identité Administrateur
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block font-semibold">Nom complet</span>
                <span className="font-bold text-slate-900">{user?.name || 'Administrateur GoRéparr'}</span>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block font-semibold">Email officiel</span>
                <span className="font-bold text-slate-900 font-mono">{user?.email || 'admin@goreparr.bj'}</span>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block font-semibold">Privilèges</span>
                <span className="font-extrabold text-red-600">Accès Super-Admin (Root)</span>
              </div>
            </div>
          </div>

          <div className="bg-amber-50/70 p-6 rounded-3xl border border-amber-200/80 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-amber-900 font-bold">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Protocole de Sécurité 4h</span>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Pour protéger l'intégrité financière et les données sensibles du réseau GoRéparr, les sessions administrateurs sont révoquées automatiquement après <strong>4 heures</strong> d'inactivité ou à l'expiration du jeton d'accès.
            </p>
          </div>

        </div>

        {/* Right column: Change Password Form */}
        <div className="lg:col-span-2">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-bold">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Modification du Mot de Passe</h2>
                <p className="text-xs text-slate-500">Mettez à jour vos identifiants pour sécuriser votre console admin.</p>
              </div>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-5">
              
              {/* Current Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Mot de passe actuel
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Saisissez votre mot de passe actuel"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Nouveau mot de passe (min. 8 caractères)
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="Au moins 8 caractères"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Confirmer le nouveau mot de passe
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Retapez le nouveau mot de passe à l'identique"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mise à jour en cours...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Enregistrer le nouveau mot de passe</span>
                    </>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>

      </div>

    </div>
  )
}
