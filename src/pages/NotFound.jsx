import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { Wrench, Home, ArrowLeft } from 'lucide-react'
import ErrorFeedbackWidget from '@/components/ui/ErrorFeedbackWidget'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#0F172A] text-white flex flex-col justify-between p-6 sm:p-12 text-left relative overflow-hidden">
      
      {/* Glow ambient background lights */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/15 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-amber-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header Logo */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between z-10">
        <RouterLink to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Wrench className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-white">
            Go<span className="text-orange-500">Réparr</span>
          </span>
        </RouterLink>
      </div>

      {/* Main Content */}
      <div className="max-w-xl mx-auto my-auto text-center space-y-6 z-10 py-10 w-full">
        <span className="text-7xl sm:text-9xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-orange-500 via-amber-400 to-white">
          404
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
          Oups ! Page introuvable
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
          La page que vous recherchez n'existe pas, a été déplacée ou l'adresse saisie est incorrecte.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs border border-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Page précédente</span>
          </button>

          <RouterLink to="/" className="w-full sm:w-auto">
            <button
              type="button"
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Retour à l'accueil</span>
            </button>
          </RouterLink>
        </div>

        {/* Widget contextuel de signalement d'erreur GoRéparr */}
        <div className="pt-6">
          <ErrorFeedbackWidget
            errorType="404"
            title="Un problème avec ce lien ?"
            subtitle="Décrivez ce que vous cherchiez pour aider l'équipe technique GoRéparr à corriger cette anomalie."
          />
        </div>
      </div>

      {/* Footer copyright */}
      <div className="max-w-7xl w-full mx-auto text-center text-xs text-slate-500 z-10">
        © 2026 GoRéparr Bénin — Tous droits réservés.
      </div>
    </div>
  )
}
