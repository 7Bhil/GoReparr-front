import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { 
  Landmark, 
  TrendingUp, 
  FileText, 
  BookOpen, 
  CreditCard, 
  DollarSign, 
  Scale, 
  ArrowUpRight, 
  ArrowDownRight, 
  CheckCircle2, 
  AlertCircle,
  Building2,
  Receipt
} from 'lucide-react'
import { api } from '@/services/api'

export default function FinanceHome() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    api.get('/admin/stats')
      .then((res) => {
        if (isMounted) setStats(res?.data || res)
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => { isMounted = false }
  }, [])

  const financials = stats?.financials || {
    gmv_total: 0,
    net_commission_goreparr: 0,
    artisan_payouts_total: 0
  }
  const serverRate = financials.commission_rate ?? financials.average_commission_rate ?? null
  const rateSuffix = serverRate !== null ? ` (${serverRate}% serveur)` : ''
  const netSuffix = serverRate !== null ? ` (${Math.round((100 - Number(serverRate)) * 10) / 10}%)` : ''

  const kpis = [
    {
      label: 'Chiffre d\'Affaires Plateforme (GMV)',
      value: `${Number(financials.gmv_total || 0).toLocaleString('fr-FR')} FCFA`,
      detail: 'Volume d\'affaires brut traité',
      icon: TrendingUp,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50 border-blue-200'
    },
    {
      label: `Produits d'Exploitation${rateSuffix}`,
      value: `${Number(financials.net_commission_goreparr || 0).toLocaleString('fr-FR')} FCFA`,
      detail: 'Revenus nets commissions GoRéparr (grille serveur)',
      icon: DollarSign,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50 border-emerald-200'
    },
    {
      label: `Total Règlements Artisans${netSuffix}`,
      value: `${Number(financials.artisan_payouts_total || 0).toLocaleString('fr-FR')} FCFA`,
      detail: 'Dettes fournisseurs de services réglées',
      icon: CreditCard,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50 border-amber-200'
    },
    {
      label: 'TVA Collectée Estimée (18%)',
      value: `${Number(Math.round((financials.net_commission_goreparr || 0) * 0.18)).toLocaleString('fr-FR')} FCFA`,
      detail: 'Code Général des Impôts (DGI Bénin)',
      icon: Receipt,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50 border-purple-200'
    }
  ]

  return (
    <div className="space-y-8 text-left font-sans">
      
      {/* Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0E3864] to-slate-800 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-emerald-500 text-xs font-bold uppercase tracking-wider text-white inline-block">
              SYSCOHADA & CGI Bénin
            </span>
            <span className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
              <Scale className="w-3.5 h-3.5" /> Norme OHADA Révisée
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-heading">
            Tableau de Bord de la Direction Financière
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Supervision de la comptabilité générale de l'entreprise, des déclarations fiscales (TVA, AIB, IS) et de la trésorerie globale (Comptes Bancaires & Mobile Money).
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link to="/finance/syscohada">
            <button className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-md">
              Livre Journal OHADA
            </button>
          </Link>
          <Link to="/finance/fiscalite">
            <button className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/20">
              Fiscalité DGI
            </button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((c, i) => {
          const Icon = c.icon
          return (
            <div key={i} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className={`p-3 rounded-xl border ${c.bgColor} ${c.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{c.label}</p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{c.value}</h3>
              <p className="text-xs text-slate-400 mt-1">{c.detail}</p>
            </div>
          )
        })}
      </div>

      {/* Two columns: Legal Framework & Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Compliance & Calendar */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-base font-heading flex items-center gap-2">
              <Scale className="w-5 h-5 text-emerald-600" />
              Échéancier Fiscal & Social (République du Bénin)
            </h3>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">Déclaration TVA & AIB (DGI e-Services)</p>
                <p className="text-[11px] text-slate-500">Télédéclaration mensuelle obligatoire</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px] border border-blue-200">
                Chaque 10 du mois
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">Cotisations Sociales CNSS</p>
                <p className="text-[11px] text-slate-500">Déclaration des salaires du personnel (16,4% + 3,6%)</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 font-bold text-[10px] border border-purple-200">
                Chaque 15 du mois
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">Acomptes Provisionnels IS (Impôt Sociétés)</p>
                <p className="text-[11px] text-slate-500">Règlement trimestriel d'impôt sur les bénéfices</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px] border border-amber-200">
                10 Mars / Juin / Nov
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">Dépôt États Financiers SYSCOHADA</p>
                <p className="text-[11px] text-slate-500">Liasse fiscale annuelle (Bilan, Compte Résultat, TFT)</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                30 Avril de chaque an
              </span>
            </div>
          </div>
        </div>

        {/* Global Treasury & Operations */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-base font-heading flex items-center gap-2">
              <Landmark className="w-5 h-5 text-blue-600" />
              Comptes de Trésorerie Entreprise
            </h3>
            <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Solde Actif
            </span>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xs">
                  BNC
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Compte Bancaire Principal (BOA / Ecobank)</p>
                  <p className="text-[11px] text-slate-500">Compte courant entreprise (RIB Bénin)</p>
                </div>
              </div>
              <p className="text-xs font-bold text-slate-900">SYSCOHADA #521</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-xs">
                  MTN
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Compte Marchand MTN Mobile Money</p>
                  <p className="text-[11px] text-slate-500">Collecte paiements & virements artisans</p>
                </div>
              </div>
              <p className="text-xs font-bold text-slate-900">SYSCOHADA #571</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500 text-white flex items-center justify-center font-black text-xs">
                  MOOV
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">Compte Marchand Moov Money</p>
                  <p className="text-[11px] text-slate-500">Canal passerelle SasPay & USSD Push</p>
                </div>
              </div>
              <p className="text-xs font-bold text-slate-900">SYSCOHADA #572</p>
            </div>
          </div>

          <div className="pt-2">
            <Link to="/finance/tresorerie">
              <button className="w-full py-2.5 rounded-xl border-2 border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold transition-all">
                Accéder au Rapprochement Bancaire →
              </button>
            </Link>
          </div>
        </div>

      </div>

    </div>
  )
}
