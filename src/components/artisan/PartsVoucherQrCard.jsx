import { useEffect, useMemo, useState } from 'react'
import { QrCode, Ticket, Clock, ShieldCheck, Store, MapPin, Phone, ExternalLink } from 'lucide-react'
import { api } from '@/services/api'
import { generateQrMatrix } from '@/utils/qrCode'

export default function PartsVoucherQrCard({ orderId, enabled = true }) {
  const [voucher, setVoucher] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!orderId || !enabled) {
      setVoucher(null)
      return
    }
    let active = true
    setLoading(true)
    api
      .get(`/orders/${orderId}/parts-voucher`, { staleTimeMs: 10000 })
      .then((res) => {
        if (!active) return
        setVoucher(res?.voucher || null)
      })
      .catch(() => {
        if (active) setVoucher(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [orderId, enabled])

  const matrix = useMemo(() => {
    if (!voucher?.qr_payload) return null
    try {
      return generateQrMatrix(voucher.qr_payload)
    } catch {
      return null
    }
  }, [voucher?.qr_payload])

  if (!enabled || loading || !voucher) return null

  const isExpired = voucher.is_expired || voucher.status !== 'active'
  const expiresLabel = voucher.expires_at
    ? new Date(voucher.expires_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-3 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 font-extrabold text-[#0E3864]">
            <Ticket className="w-4 h-4 text-[#FD6D00]" />
            <span>Bon Pièces Grossiste (Zéro Cash)</span>
          </div>
          <p className="text-[11px] text-slate-600 mt-1">
            Présentez ce QR Code chez le grossiste partenaire pour retirer les pièces. L&apos;artisan devra dicter le code OTP envoyé sur son WhatsApp.
          </p>
        </div>
        <span className="font-mono font-black text-[#0E3864] text-[11px]">{voucher.voucher_ref}</span>
      </div>

      {voucher.wholesaler && (
        <div className="p-3 rounded-xl bg-white border border-amber-200/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 font-extrabold text-[#0E3864]">
              <Store className="w-3.5 h-3.5 text-[#FD6D00]" />
              <span>{voucher.wholesaler.shop_name}</span>
            </div>
            <p className="text-[11px] text-slate-600 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span>
                {voucher.wholesaler.address}
                {voucher.wholesaler.neighborhood ? `, ${voucher.wholesaler.neighborhood}` : ''} — {voucher.wholesaler.city}
              </span>
            </p>
            {voucher.wholesaler.phone && (
              <p className="text-[11px] text-slate-600 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{voucher.wholesaler.phone}</span>
              </p>
            )}
          </div>
          <a
            href={
              voucher.wholesaler.latitude && voucher.wholesaler.longitude
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${voucher.wholesaler.latitude},${voucher.wholesaler.longitude}`)}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${voucher.wholesaler.shop_name} ${voucher.wholesaler.address} ${voucher.wholesaler.city}`)}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0E3864] hover:bg-slate-800 text-white text-[11px] font-extrabold shrink-0 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-[#FD6D00]" />
            <span>Itinéraire Maps</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {matrix ? (
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-white p-2.5 rounded-2xl border border-amber-200 shrink-0">
            <svg
              width="136"
              height="136"
              viewBox={`0 0 ${matrix.length + 4} ${matrix.length + 4}`}
              role="img"
              aria-label={`QR Code Bon Pièces ${voucher.voucher_ref}`}
              className="block"
            >
              <rect width={matrix.length + 4} height={matrix.length + 4} fill="#FFFFFF" />
              {matrix.map((row, r) =>
                row.map((cell, c) =>
                  cell ? (
                    <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width="1" height="1" fill="#0E3864" />
                  ) : null
                )
              )}
            </svg>
          </div>
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
              <QrCode className="w-4 h-4 text-[#FD6D00]" />
              <span>Montant plafond : {Number(voucher.amount_xof || 0).toLocaleString('fr-FR')} FCFA</span>
            </div>
            {expiresLabel && (
              <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 font-semibold">
                <Clock className="w-3.5 h-3.5" />
                <span>Valable jusqu&apos;à {expiresLabel}</span>
              </div>
            )}
            {Array.isArray(voucher.parts_list) && voucher.parts_list.length > 0 && (
              <ul className="mt-2 space-y-1 text-[11px] text-slate-700">
                {voucher.parts_list.map((part, idx) => (
                  <li key={idx} className="font-semibold">
                    • {part.label} × {part.quantity || 1}
                  </li>
                ))}
              </ul>
            )}
            {isExpired ? (
              <p className="text-[11px] font-bold text-red-700 mt-1">
                Ce bon est expiré ou déjà utilisé.
              </p>
            ) : (
              <p className="text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1 mt-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Bon actif, à usage unique
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="text-[11px] text-slate-600">QR Code indisponible pour le moment.</p>
      )}
    </div>
  )
}
