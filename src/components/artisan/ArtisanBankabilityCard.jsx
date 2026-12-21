import { useEffect, useState } from 'react'
import {
  ShieldCheck,
  Award,
  PiggyBank,
  FileCheck2,
  Lock,
  Download,
  Loader2,
  Landmark,
} from 'lucide-react'
import { api } from '@/services/api'

const DEFAULT_SFD_PARTNERS = ['ALIDé', 'PEBCo-Bethesda', 'Renaca']

export default function ArtisanBankabilityCard({ bankabilityOverride = null }) {
  const [data, setData] = useState(bankabilityOverride)
  const [loading, setLoading] = useState(() => !bankabilityOverride)
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  useEffect(() => {
    if (bankabilityOverride) {
      setData(bankabilityOverride)
      setLoading(false)
      return undefined
    }
    let active = true
    api
      .get('/artisan/ifa', { staleTimeMs: 30000 })
      .then((res) => {
        if (!active) return
        const payload = res?.data || res
        const hasBankabilityFields =
          payload &&
          typeof payload === 'object' &&
          (payload.ifa || payload.solvency || payload.ifa_score !== undefined || payload.components || payload.tool_savings)
        setData(hasBankabilityFields ? payload : null)
      })
      .catch(() => {
        if (active) setData(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [bankabilityOverride])

  const ifaBlock = data?.ifa && typeof data.ifa === 'object' ? data.ifa : null
  const solvencyBlock = data?.solvency && typeof data.solvency === 'object' ? data.solvency : null

  const ifaScore = Math.min(100, Math.max(0, Number(ifaBlock?.ifa_score ?? data?.ifa_score ?? 0)))
  const consecutiveMonths = Math.max(
    0,
    Number(solvencyBlock?.consecutive_months ?? data?.consecutive_qualified_months ?? 0)
  )
  const qualityScore = Math.min(
    100,
    Math.max(0, Number(ifaBlock?.quality_score ?? data?.components?.quality ?? 0))
  )
  const financialScore = Math.min(
    100,
    Math.max(0, Number(ifaBlock?.discipline_score ?? data?.components?.financial_discipline ?? 0))
  )
  const reactivityScore = Math.min(
    100,
    Math.max(0, Number(ifaBlock?.reactivity_score ?? data?.components?.reactivity ?? 0))
  )

  const savingsRate = Number(data?.tool_savings?.rate_percent ?? 5)
  const savingsAccumulated = Math.max(
    0,
    Number(
      ifaBlock?.total_micro_savings_xof ??
        ifaBlock?.micro_savings_xof ??
        data?.tool_savings?.accumulated_amount ??
        0
    )
  )
  const savingsTarget = Math.max(1, Number(data?.tool_savings?.target_amount ?? 150000))
  const savingsPercent = Math.min(100, Math.round((savingsAccumulated / savingsTarget) * 100))

  // Débloqué UNIQUEMENT lorsque le serveur renvoie explicitement eligible === true (solvency ou certificate)
  const isCertificateUnlocked =
    solvencyBlock?.eligible === true || data?.certificate?.eligible === true

  const sfdPartners =
    Array.isArray(solvencyBlock?.sfd_partners) && solvencyBlock.sfd_partners.length > 0
      ? solvencyBlock.sfd_partners
      : Array.isArray(data?.certificate?.sfd_partners) && data.certificate.sfd_partners.length > 0
      ? data.certificate.sfd_partners
      : DEFAULT_SFD_PARTNERS

  const handleDownloadCertificate = async () => {
    if (!isCertificateUnlocked || downloading) return
    setDownloading(true)
    setDownloadError('')
    try {
      const endpoint = data?.certificate?.download_endpoint || '/artisan/solvency-certificate'
      const blob = await api.getBlob(endpoint)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `Certificat-Solvabilite-GoReparr-SFD.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setDownloadError(
        err?.message || 'Impossible de télécharger le Certificat SFD signé pour le moment.'
      )
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center">
        <Loader2 className="w-5 h-5 animate-spin text-[#FD6D00] mx-auto" />
        <p className="text-xs text-slate-500 mt-2">Chargement de votre Passeport de Bancabilité...</p>
      </div>
    )
  }

  if (!data) {
    return null
  }

  const components = [
    { key: 'quality', label: 'Qualité', weight: '40%', value: qualityScore, bar: 'bg-emerald-600' },
    { key: 'financial', label: 'Discipline Financière & Pièces', weight: '30%', value: financialScore, bar: 'bg-[#0E3864]' },
    { key: 'reactivity', label: 'Réactivité & Ponctualité', weight: '30%', value: reactivityScore, bar: 'bg-[#FD6D00]' },
  ]

  return (
    <section
      data-testid="artisan-bankability-card"
      className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-[#FD6D00]">
            <Landmark className="w-3.5 h-3.5" /> Passeport de Bancabilité Artisan
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-0.5 flex items-center gap-2">
            <Award className="w-5 h-5 text-[#0E3864]" />
            Indice de Fiabilité Artisan (IFA)
          </h2>
        </div>

        <div className="px-4 py-2.5 rounded-2xl bg-[#0E3864] text-white text-right shrink-0">
          <span className="block text-[10px] font-bold uppercase text-slate-300">Score IFA officiel</span>
          <span data-testid="ifa-score-value" className="text-2xl font-black text-amber-300 tabular-nums">
            {ifaScore} / 100
          </span>
        </div>
      </div>

      {/* 3 Composantes IFA : 40% / 30% / 30% */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {components.map((comp) => (
          <div key={comp.key} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-800">{comp.label}</span>
              <span className="font-mono font-bold text-slate-500">{comp.weight}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
              <div className={`h-full rounded-full ${comp.bar}`} style={{ width: `${comp.value}%` }} />
            </div>
            <span className="block text-right text-xs font-black text-slate-900 tabular-nums">
              {comp.value} / 100
            </span>
          </div>
        ))}
      </div>

      {/* Jauge Micro-épargne outillage (5%) */}
      <div data-testid="tool-savings-gauge" className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
            <PiggyBank className="w-4 h-4 text-emerald-600" />
            Micro-épargne outillage ({savingsRate}%)
          </span>
          <span className="text-sm font-black text-emerald-800 tabular-nums">
            {savingsAccumulated.toLocaleString('fr-FR')} FCFA / {savingsTarget.toLocaleString('fr-FR')} FCFA
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-emerald-100 overflow-hidden">
          <div
            role="progressbar"
            aria-valuenow={savingsPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${savingsPercent}%` }}
          />
        </div>
        <p className="text-[11px] text-emerald-800">
          {savingsPercent}% de votre objectif d&apos;équipement pro atteint grâce au prélèvement automatique de {savingsRate}%.
        </p>
      </div>

      {/* Certificat de Revenus & Solvabilité GoRéparr (PDF signé compatible SFD) */}
      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {isCertificateUnlocked ? (
              <FileCheck2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <Lock className="w-5 h-5 text-slate-400 shrink-0" />
            )}
            <h3 className="text-sm font-black text-slate-900">
              Certificat de Revenus & Solvabilité GoRéparr (PDF signé)
            </h3>
          </div>
          <p className="text-xs text-slate-600">
            Compatible SFD partenaires : <strong>{sfdPartners.join(', ')}</strong>.
          </p>
          <p data-testid="sfd-certificate-status" className="text-[11px] font-bold text-slate-500">
            {isCertificateUnlocked
              ? `Débloqué : IFA ≥ 80 validé sur ${consecutiveMonths} mois consécutifs.`
              : `Verrouillé : requis IFA ≥ 80 sur 3 mois consécutifs (${consecutiveMonths}/3 mois validés).`}
          </p>
          {downloadError && (
            <p role="alert" className="text-xs font-bold text-red-600 mt-1">
              {downloadError}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!isCertificateUnlocked || downloading}
          onClick={handleDownloadCertificate}
          className={`px-5 py-3 rounded-2xl font-extrabold text-xs inline-flex items-center justify-center gap-2 shrink-0 transition-colors ${
            isCertificateUnlocked
              ? 'bg-[#0E3864] hover:bg-slate-800 text-white shadow-sm'
              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
          }`}
        >
          {downloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isCertificateUnlocked ? (
            <Download className="w-4 h-4" />
          ) : (
            <ShieldCheck className="w-4 h-4" />
          )}
          <span>Télécharger le Certificat SFD (PDF)</span>
        </button>
      </div>
    </section>
  )
}
