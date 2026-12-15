import { useMemo, useState } from 'react'
import { QrCode, ShieldCheck, CheckCircle2, XCircle, Camera } from 'lucide-react'
import {
  generateQrMatrix,
  buildOrderQrPayload,
  verifyOrderQrInput,
} from '@/utils/qrCode'

export default function OrderQrPass({
  orderRef,
  clientName = '',
  serverCode = '',
  mode = 'client', // 'client' | 'artisan'
}) {
  const [scanInput, setScanInput] = useState('')
  const [scanStatus, setScanStatus] = useState(null) // null | 'valid' | 'invalid'
  const [cameraNotice, setCameraNotice] = useState('')

  const qrInfo = useMemo(
    () => buildOrderQrPayload({ orderRef, clientName, serverCode }),
    [orderRef, clientName, serverCode]
  )

  const matrix = useMemo(() => generateQrMatrix(qrInfo.payload), [qrInfo.payload])

  const handleVerifyInput = (val = scanInput) => {
    const ok = verifyOrderQrInput(val, { orderRef: qrInfo.orderRef, serverCode })
    setScanStatus(ok ? 'valid' : 'invalid')
  }

  const handleCameraDetect = async () => {
    setCameraNotice('')
    if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
      setCameraNotice(
        'Le scan caméra direct n’est pas supporté par ce navigateur. Saisissez le code à 6 caractères affiché chez le client.'
      )
      return
    }
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraNotice('Caméra indisponible. Utilisez le code de vérification manuel ci-dessous.')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      const video = document.createElement('video')
      video.srcObject = stream
      await video.play()
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] })
      const detected = await detector.detect(video)
      stream.getTracks().forEach((t) => t.stop())
      if (detected && detected[0]?.rawValue) {
        const raw = detected[0].rawValue
        setScanInput(raw)
        handleVerifyInput(raw)
      } else {
        setCameraNotice('Aucun QR code détecté. Saisissez le code manuellement.')
      }
    } catch {
      setCameraNotice('Accès caméra refusé ou indisponible. Saisissez le code manuellement.')
    }
  }

  if (mode === 'artisan') {
    return (
      <div className="p-4 rounded-2xl bg-[#F4F7FB] border border-[#DCE5EF] space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-extrabold text-[#0E3864]">
            <QrCode className="w-4 h-4 text-[#FD6D00]" />
            <span>Vérifier l&apos;identité du client (QR / Code)</span>
          </div>
          <button
            type="button"
            onClick={handleCameraDetect}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0E3864] hover:bg-slate-800 text-white font-bold text-[11px]"
          >
            <Camera className="w-3.5 h-3.5 text-[#FD6D00]" />
            <span>Scanner QR</span>
          </button>
        </div>

        <p className="text-[11px] text-[#4A5D75] leading-relaxed">
          À votre arrivée, demandez au client son QR code GoRéparr ou son code court pour confirmer qu&apos;il s&apos;agit bien de la bonne intervention.
        </p>

        <div className="flex gap-2">
          <input
            type="text"
            value={scanInput}
            onChange={(e) => {
              setScanInput(e.target.value.toUpperCase())
              setScanStatus(null)
            }}
            placeholder="Code client (6 car.) ou payload QR"
            className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#DCE5EF] font-mono font-bold text-[#0E3864] focus:outline-none focus:border-[#FD6D00]"
          />
          <button
            type="button"
            disabled={!scanInput.trim()}
            onClick={() => handleVerifyInput()}
            className="px-4 py-2 rounded-xl bg-[#FD6D00] hover:bg-[#DF5E00] text-white font-extrabold disabled:opacity-50"
          >
            Vérifier
          </button>
        </div>

        {cameraNotice && <p className="text-[11px] text-amber-700 font-semibold">{cameraNotice}</p>}

        {scanStatus === 'valid' && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Client vérifié pour la mission #{qrInfo.orderRef}.</span>
          </div>
        )}

        {scanStatus === 'invalid' && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Code incorrect pour cette mission. Vérifiez auprès du client.</span>
          </div>
        )}
      </div>
    )
  }

  const size = matrix.length
  return (
    <div className="p-4 rounded-2xl bg-[#F4F7FB] border border-[#DCE5EF] flex flex-col sm:flex-row items-center gap-4 text-left">
      <div className="bg-white p-2.5 rounded-2xl border border-[#DCE5EF] shadow-2xs shrink-0">
        <svg
          width="112"
          height="112"
          viewBox={`0 0 ${size + 4} ${size + 4}`}
          role="img"
          aria-label={`QR code de vérification intervention ${qrInfo.orderRef}`}
          className="block"
        >
          <rect width={size + 4} height={size + 4} fill="#FFFFFF" />
          {matrix.map((row, r) =>
            row.map((cell, c) =>
              cell ? (
                <rect
                  key={`${r}-${c}`}
                  x={c + 2}
                  y={r + 2}
                  width="1"
                  height="1"
                  fill="#0E3864"
                />
              ) : null
            )
          )}
        </svg>
      </div>

      <div className="space-y-1.5 min-w-0 text-center sm:text-left">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0E3864] font-heading">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Pass QR de vérification artisan</span>
        </div>
        <p className="text-[11px] text-[#4A5D75] leading-relaxed">
          Présentez ce QR code (ou le code ci-dessous) à l&apos;artisan à son arrivée pour confirmer qu&apos;il intervient bien pour votre commande.
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white border border-[#DCE5EF]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#64768C]">
            Code client
          </span>
          <span className="font-mono text-sm font-black text-[#FD6D00] tracking-wider">
            {qrInfo.code}
          </span>
        </div>
      </div>
    </div>
  )
}
