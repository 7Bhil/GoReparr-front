import { useState } from 'react'
import { 
  Settings, 
  ShieldCheck, 
  Percent, 
  Radio, 
  Bell, 
  Lock, 
  Save, 
  CheckCircle2
} from 'lucide-react'

export default function AdminSettings() {
  const [commissionRate, setCommissionRate] = useState(15)
  const [dispatchRadius, setDispatchRadius] = useState(5)
  const [autoApproval, setAutoApproval] = useState(false)
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)

  const handleSave = (e) => {
    e.preventDefault()
    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 3000)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Paramètres du Système & Réseau</h1>
        <p className="text-xs text-slate-500 mt-1">Configurez le taux de commission, le rayon d'attribution GPS et les règles de sécurité.</p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Paramètres système mis à jour avec succès et appliqués en temps réel !</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Commission & Tarification */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center font-bold">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Commission GoRéparr</h2>
              <p className="text-xs text-slate-500">Pourcentage prélevé sur chaque intervention terminée</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Taux de commission (%)</label>
              <input
                type="number"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-extrabold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Rayon de recherche GPS (km)</label>
              <input
                type="number"
                value={dispatchRadius}
                onChange={(e) => setDispatchRadius(Number(e.target.value))}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-extrabold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>
        </div>

        {/* Dispatch Rules & System Modes */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Règles d'Approbation & Maintenance</h2>
              <p className="text-xs text-slate-500">Contrôle du mode maintenance et des validations automatiques</p>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <p className="text-xs font-extrabold text-slate-900">Validation automatique des dossiers CNI</p>
                <p className="text-[11px] text-slate-500">Approuve automatiquement les artisans dont la CNI et l'IFU sont conformes sans revue manuelle.</p>
              </div>
              <input
                type="checkbox"
                checked={autoApproval}
                onChange={(e) => setAutoApproval(e.target.checked)}
                className="w-5 h-5 rounded text-orange-500 focus:ring-orange-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-red-50/50 border border-red-200">
              <div>
                <p className="text-xs font-extrabold text-red-900">Mode Maintenance d'Urgence</p>
                <p className="text-[11px] text-red-600">Désactive temporairement la création de nouvelles commandes pour maintenance serveur.</p>
              </div>
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="w-5 h-5 rounded text-red-600 focus:ring-red-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Enregistrer la configuration</span>
          </button>
        </div>

      </form>

    </div>
  )
}
