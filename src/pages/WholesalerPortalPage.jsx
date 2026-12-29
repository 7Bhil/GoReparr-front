import { useEffect, useRef, useState } from 'react'
import {
  QrCode,
  Camera,
  CameraOff,
  ShieldCheck,
  PackageCheck,
  AlertTriangle,
  CheckCircle2,
  History,
  Loader2,
  Search,
  LogOut,
  XCircle,
  Store,
  MapPin,
  Wallet,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/services/api'

const STATUS_META = {
  valid: {
    label: 'Bon valide — Prêt à remettre',
    className: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
  already_used: {
    label: 'Bon déjà utilisé (Anti-rejeu)',
    className: 'bg-red-50 border-red-200 text-red-800',
  },
  expired: {
    label: 'Bon expiré — Remise refusée',
    className: 'bg-amber-50 border-amber-200 text-amber-900',
  },
  invalid: {
    label: 'Code invalide ou introuvable',
    className: 'bg-red-50 border-red-200 text-red-800',
  },
}

export default function WholesalerPortalPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [codeInput, setCodeInput] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [redeeming, setRedeeming] = useState(false)
  const [otpInput, setOtpInput] = useState('')
  const [otpRequested, setOtpRequested] = useState(false)
  const [requestingOtp, setRequestingOtp] = useState(false)
  const [voucherResult, setVoucherResult] = useState(null)
  const [feedback, setFeedback] = useState(null) // { type: 'success' | 'error' | 'warning', text: string }
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [ledger, setLedger] = useState(null)

  // Scanner caméra mobile (BarcodeDetector natif si disponible)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const scanRafRef = useRef(null)

  const stopCamera = () => {
    if (scanRafRef.current) {
      cancelAnimationFrame(scanRafRef.current)
      scanRafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setScannerOpen(false)
  }

  useEffect(() => {
    let active = true
    api
      .get('/wholesaler/me', { staleTimeMs: 15000 })
      .then((res) => {
        if (!active) return
        setProfile(res?.profile || null)
        setLedger(res?.ledger || null)
      })
      .catch(() => {})

    api
      .get('/wholesaler/vouchers/history', { staleTimeMs: 15000 })
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res) ? res : res?.data || res?.vouchers || []
        setHistory(list)
      })
      .catch(() => {
        if (active) setHistory([])
      })
      .finally(() => {
        if (active) setHistoryLoading(false)
      })

    return () => {
      active = false
      stopCamera()
    }
  }, [])

  const verifyVoucherCode = async (rawCode) => {
    const rawTrimmed = String(rawCode || '').trim()
    const isSignedQrPayload = rawTrimmed.split('.').length === 3
    const cleanCode = isSignedQrPayload ? rawTrimmed : rawTrimmed.toUpperCase()
    if (!cleanCode) {
      setFeedback({ type: 'error', text: 'Veuillez scanner un QR Code ou saisir le code du bon.' })
      return
    }
    setVerifying(true)
    setFeedback(null)
    setVoucherResult(null)
    setOtpInput('')
    setOtpRequested(false)
    try {
      const res = await api.post(
        '/wholesaler/vouchers/verify',
        isSignedQrPayload ? { qr_payload: rawTrimmed } : { code: cleanCode }
      )
      const rawVoucher = res?.voucher || res?.data || res || {}
      const rawStatus = String(rawVoucher?.status || res?.status || '').toLowerCase()
      const status =
        rawStatus === 'active' || rawStatus === 'valid'
          ? 'valid'
          : rawStatus === 'redeemed' || rawStatus === 'already_used'
            ? 'already_used'
            : rawStatus === 'expired'
              ? 'expired'
              : res?.valid
                ? 'valid'
                : 'invalid'
      const voucher = {
        ...rawVoucher,
        ...(res && typeof res === 'object' ? {
          order_ref: rawVoucher.order_ref ?? res.order_ref,
          covered_amount: rawVoucher.covered_amount ?? rawVoucher.amount_xof ?? res.covered_amount ?? res.amount ?? 0,
          amount: rawVoucher.amount_xof ?? rawVoucher.amount ?? res.amount ?? 0,
          parts: rawVoucher.parts_list || rawVoucher.parts || res.parts || [],
          artisan: rawVoucher.artisan || res.artisan || null,
        } : {}),
        code: rawVoucher.voucher_ref || rawVoucher.code || res?.code || cleanCode,
        status,
      }
      setVoucherResult(voucher)
      if (status === 'already_used') {
        setFeedback({
          type: 'error',
          text: voucher?.message || 'Ce bon a déjà été encaissé. Remise bloquée (protection anti-rejeu).',
        })
      } else if (status === 'expired') {
        setFeedback({
          type: 'warning',
          text: voucher?.message || 'Ce bon est expiré et ne peut plus être honoré.',
        })
      } else if (status !== 'valid') {
        setFeedback({
          type: 'error',
          text: voucher?.message || 'Bon introuvable ou non autorisé.',
        })
      }
    } catch (err) {
      const errStatus = String(err?.data?.status || '').toLowerCase()
      const normalizedStatus = errStatus === 'already_used' || errStatus === 'expired' ? errStatus : 'invalid'
      setVoucherResult({ code: cleanCode, status: normalizedStatus })
      setFeedback({
        type: normalizedStatus === 'expired' ? 'warning' : 'error',
        text: err?.message || 'Impossible de vérifier ce bon auprès du serveur.',
      })
    } finally {
      setVerifying(false)
    }
  }

  const startCameraScan = async () => {
    setCameraError('')
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Caméra indisponible sur cet appareil. Utilisez la saisie manuelle ci-dessous.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      setScannerOpen(true)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }

      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
        const tick = async () => {
          if (!videoRef.current || !streamRef.current) return
          try {
            const barcodes = await detector.detect(videoRef.current)
            if (barcodes?.length > 0 && barcodes[0].rawValue) {
              const scanned = barcodes[0].rawValue.trim()
              stopCamera()
              setCodeInput(scanned)
              verifyVoucherCode(scanned)
              return
            }
          } catch {
            // Continuer la boucle scan
          }
          scanRafRef.current = requestAnimationFrame(tick)
        }
        scanRafRef.current = requestAnimationFrame(tick)
      } else {
        setCameraError('Scan QR automatique non supporté par ce navigateur : utilisez la saisie manuelle du code.')
      }
    } catch {
      setCameraError('Accès caméra refusé. Utilisez la saisie manuelle du code de secours.')
    }
  }

  const handleRequestOtp = async () => {
    if (!voucherResult || voucherResult.status !== 'valid' || requestingOtp) return
    const rawInput = String(codeInput || '').trim()
    const isSignedQrPayload = rawInput.split('.').length === 3
    setRequestingOtp(true)
    setFeedback(null)
    try {
      const res = await api.post(
        '/wholesaler/vouchers/request-otp',
        isSignedQrPayload
          ? { qr_payload: rawInput }
          : { code: voucherResult.code || rawInput.toUpperCase() }
      )
      setOtpRequested(true)
      setFeedback({
        type: 'success',
        text: res?.message || "Code OTP envoyé à l'artisan. Demandez-lui de vous le dicter.",
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || "Impossible d'envoyer le code OTP à l'artisan.",
      })
    } finally {
      setRequestingOtp(false)
    }
  }

  const handleRedeem = async () => {
    if (!voucherResult || voucherResult.status !== 'valid' || redeeming) return
    if (!/^\d{4}$/.test(otpInput.trim())) {
      setFeedback({
        type: 'error',
        text: "Demandez le code OTP à 4 chiffres à l'artisan puis saisissez-le avant de valider.",
      })
      return
    }
    setRedeeming(true)
    setFeedback(null)
    try {
      const res = await api.post(
        `/wholesaler/vouchers/${encodeURIComponent(voucherResult.code)}/redeem`,
        { code: voucherResult.code, otp: otpInput.trim() }
      )
      const redeemedVoucher = res?.voucher || res?.data || {
        ...voucherResult,
        status: 'already_used',
        redeemed_at: new Date().toISOString(),
      }
      setVoucherResult({ ...voucherResult, ...redeemedVoucher, status: 'redeemed' })
      setFeedback({
        type: 'success',
        text: res?.message || 'Remise des pièces validée ! Bon encaissé dans votre historique Zéro Cash.',
      })
      setHistory((prev) => [
        {
          code: voucherResult.code,
          artisan_name: voucherResult.artisan?.name || voucherResult.artisan_name || 'Artisan vérifié',
          covered_amount: voucherResult.covered_amount ?? voucherResult.amount ?? 0,
          redeemed_at: redeemedVoucher.redeemed_at || new Date().toISOString(),
          items_count: Array.isArray(voucherResult.parts) ? voucherResult.parts.length : 0,
        },
        ...prev.filter((item) => item.code !== voucherResult.code),
      ])
    } catch (err) {
      const status = String(err?.data?.status || '').toLowerCase()
      if (status === 'already_used' || err?.status === 409) {
        setVoucherResult((prev) => (prev ? { ...prev, status: 'already_used' } : prev))
        setFeedback({
          type: 'error',
          text: err?.message || 'Ce bon a déjà été utilisé (anti-rejeu serveur).',
        })
      } else if (status === 'expired' || err?.status === 410) {
        setVoucherResult((prev) => (prev ? { ...prev, status: 'expired' } : prev))
        setFeedback({
          type: 'warning',
          text: err?.message || 'Ce bon est expiré.',
        })
      } else {
        setFeedback({
          type: 'error',
          text: err?.message || 'Échec de validation de la remise. Réessayez.',
        })
      }
    } finally {
      setRedeeming(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const partsList = Array.isArray(voucherResult?.parts)
    ? voucherResult.parts
    : Array.isArray(voucherResult?.items)
    ? voucherResult.items
    : []

  const coveredAmount = Number(voucherResult?.covered_amount ?? voucherResult?.amount ?? 0)
  const statusInfo = voucherResult?.status ? STATUS_META[voucherResult.status] : null

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#0E3864] text-white px-4 py-3.5 shadow-sm sticky top-0 z-30">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FD6D00] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black leading-tight">
                Portail Grossistes GoRéparr
              </h1>
              <p className="text-[11px] text-slate-200">
                Zéro Cash • {user?.name || 'Magasinier partenaire'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Quitter</span>
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-5">
        {/* Bandeau Magasin & Grand Livre Mensuel 85% */}
        {(profile || ledger) && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {profile && (
              <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs space-y-2">
                <div className="flex items-center gap-2 text-[#0E3864]">
                  <Store className="w-4 h-4 text-[#FD6D00]" />
                  <h2 className="text-sm font-black font-heading truncate">{profile.shop_name}</h2>
                </div>
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {profile.address}, {profile.city}
                  </span>
                </p>
                {Array.isArray(profile.trades) && profile.trades.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {profile.trades.map((trade) => (
                      <span
                        key={trade}
                        className="px-2 py-0.5 rounded-full bg-[#0E3864]/10 text-[#0E3864] text-[10px] font-extrabold"
                      >
                        {trade}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {ledger && (
              <div className="bg-[#0E3864] text-white rounded-3xl p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                    Grand Livre Fournisseur (85% net)
                  </span>
                  <Wallet className="w-4 h-4 text-[#FD6D00]" />
                </div>
                <div className="mt-2">
                  <p className="text-2xl font-black font-heading text-amber-300 tabular-nums">
                    {Number(ledger.net_payable_85_month || 0).toLocaleString('fr-FR')} FCFA
                  </p>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {ledger.redeemed_count_month || 0} bon(s) validé(s) ce mois • Brut :{' '}
                    {Number(ledger.gross_amount_month || 0).toLocaleString('fr-FR')} FCFA
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Zone Scan QR & Saisie manuelle */}
        <section className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900">Vérifier un bon pièces (3s)</h2>
              <p className="text-xs text-slate-500">
                Scannez le QR Code de l&apos;artisan ou saisissez le code manuellement.
              </p>
            </div>
            <button
              type="button"
              onClick={scannerOpen ? stopCamera : startCameraScan}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-colors ${
                scannerOpen
                  ? 'bg-red-600 text-white'
                  : 'bg-[#0E3864] hover:bg-slate-800 text-white'
              }`}
            >
              {scannerOpen ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              <span>{scannerOpen ? 'Arrêter' : 'Scanner QR'}</span>
            </button>
          </div>

          {scannerOpen && (
            <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 relative">
              <video ref={videoRef} playsInline muted className="w-full max-h-64 object-cover" />
              <div className="absolute inset-0 border-2 border-[#FD6D00]/70 m-8 rounded-2xl pointer-events-none" />
            </div>
          )}

          {cameraError && (
            <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {cameraError}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              verifyVoucherCode(codeInput)
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="Saisie manuelle (ex: GR-VCH-9482)"
              aria-label="Code bon grossiste"
              className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 font-mono font-bold text-sm text-slate-900 focus:outline-none focus:border-[#FD6D00]"
            />
            <button
              type="submit"
              disabled={verifying}
              className="px-5 py-3 rounded-2xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Vérifier</span>
            </button>
          </form>

          {feedback && (
            <div
              role="alert"
              data-testid="wholesaler-feedback"
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-start gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : feedback.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              ) : feedback.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </section>

        {/* Résultat vérification instantanée */}
        {voucherResult && (
          <section
            data-testid="wholesaler-voucher-card"
            className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-black text-slate-500">
                BON {voucherResult.code}
              </span>
              {voucherResult.status === 'redeemed' ? (
                <span className="px-3 py-1 rounded-full text-[11px] font-extrabold border bg-emerald-600 text-white border-emerald-600">
                  Validé et encaissé
                </span>
              ) : statusInfo ? (
                <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${statusInfo.className}`}>
                  {statusInfo.label}
                </span>
              ) : null}
            </div>

            {voucherResult.artisan && (
              <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                {voucherResult.artisan.photo_url ? (
                  <img
                    src={voucherResult.artisan.photo_url}
                    alt={voucherResult.artisan.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#0E3864] text-white font-black text-lg flex items-center justify-center">
                    {String(voucherResult.artisan.name || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-black text-slate-900 text-sm">{voucherResult.artisan.name}</h3>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-500">
                    {voucherResult.artisan.trade || 'Artisan certifié GoRéparr'}
                    {voucherResult.order_ref ? ` • Commande ${voucherResult.order_ref}` : ''}
                  </p>
                </div>
              </div>
            )}

            {partsList.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Pièces autorisées ({partsList.length})
                </h4>
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {partsList.map((part, idx) => (
                    <li key={idx} className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white">
                      <div>
                        <span className="font-bold text-slate-900">{part.name || part.label}</span>
                        <span className="text-slate-500 ml-2">× {part.quantity || 1}</span>
                      </div>
                      {part.unit_price !== undefined && (
                        <span className="font-mono font-bold text-slate-700">
                          {Number(part.unit_price * (part.quantity || 1)).toLocaleString('fr-FR')} FCFA
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {coveredAmount > 0 && (
              <div className="p-4 rounded-2xl bg-[#0E3864] text-white flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Montant couvert GoRéparr (garanti)</span>
                <span className="text-lg font-black text-amber-300 tabular-nums">
                  {coveredAmount.toLocaleString('fr-FR')} FCFA
                </span>
              </div>
            )}

            {voucherResult.status === 'valid' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={requestingOtp}
                  className="w-full py-3 px-4 rounded-2xl bg-[#0E3864] hover:bg-slate-800 text-white font-extrabold text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {requestingOtp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-[#FD6D00]" />
                  )}
                  <span>{otpRequested ? 'Renvoyer le code OTP à l\'artisan' : "Demander le code OTP à l'artisan"}</span>
                </button>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    Code OTP artisan (4 chiffres)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-center font-mono font-black text-lg tracking-[0.4em] text-[#0E3864] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleRedeem}
                  disabled={redeeming || otpInput.trim().length !== 4}
                  className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-50"
                >
                  {redeeming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <PackageCheck className="w-5 h-5" />
                  )}
                  <span>Valider la remise des pièces</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* Historique des bons encaissés */}
        <section className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-[#0E3864]" />
              Historique des bons encaissés
            </h2>
            <span className="text-xs font-mono font-bold text-slate-500">{history.length} bon(s)</span>
          </div>

          {historyLoading ? (
            <p className="text-xs text-slate-400 py-4 text-center">Chargement de l&apos;historique...</p>
          ) : history.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-2xl">
              Aucun bon encaissé pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((item) => (
                <div key={item.code} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-black text-[#0E3864]">{item.code}</span>
                    <span className="text-slate-600 ml-2 font-semibold">{item.artisan_name}</span>
                  </div>
                  <span className="font-black text-emerald-700 tabular-nums">
                    {Number(item.covered_amount || 0).toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
