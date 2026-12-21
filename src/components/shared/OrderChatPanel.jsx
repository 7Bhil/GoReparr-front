import { useState, useEffect, useRef, useCallback } from 'react'
import {
  MessageSquare,
  Send,
  Paperclip,
  X,
  Image as ImageIcon,
  Wifi,
  RefreshCw,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { api } from '@/services/api'
import { subscribeOrderRealtime } from '@/services/realtime'

const CHAT_READ_STORAGE_PREFIX = 'goreparr_order_chat_read_'

export function getLastReadMessageKey(orderId) {
  if (!orderId || typeof localStorage === 'undefined') return null
  try {
    return localStorage.getItem(`${CHAT_READ_STORAGE_PREFIX}${orderId}`)
  } catch {
    return null
  }
}

export function markOrderMessagesRead(orderId, messages = []) {
  if (!orderId || typeof localStorage === 'undefined') return
  try {
    const lastMsg = messages[messages.length - 1]
    const marker = lastMsg ? String(lastMsg.id || lastMsg.created_at || messages.length) : String(Date.now())
    localStorage.setItem(`${CHAT_READ_STORAGE_PREFIX}${orderId}`, marker)
  } catch {
    // ignore storage errors
  }
}

export function computeUnreadMessagesCount(orderId, messages = [], currentUserId = null) {
  if (!orderId || !Array.isArray(messages) || messages.length === 0) return 0
  const lastRead = getLastReadMessageKey(orderId)
  let unread = 0
  let seenLastRead = !lastRead

  for (const msg of messages) {
    const marker = String(msg.id || msg.created_at || '')
    if (!seenLastRead) {
      if (marker && marker === lastRead) {
        seenLastRead = true
      }
      continue
    }
    const senderId = msg.sender_id ?? msg.user_id ?? msg.sender?.id
    if (currentUserId && senderId && String(senderId) === String(currentUserId)) {
      continue
    }
    unread += 1
  }

  return lastRead && !seenLastRead
    ? messages.filter((m) => {
        const senderId = m.sender_id ?? m.user_id ?? m.sender?.id
        return !(currentUserId && senderId && String(senderId) === String(currentUserId))
      }).length
    : unread
}

const STAFF_ARBITRATION_ROLES = new Set(['admin', 'moderator', 'support', 'finance', 'dev', 'developer'])

export function isStaffArbitrator(user) {
  const role = String(user?.role || '').toLowerCase().trim()
  return STAFF_ARBITRATION_ROLES.has(role)
}

export function isArbitrationMessage(raw) {
  if (!raw || typeof raw !== 'object') return false
  const msgType = String(raw.type || raw.message_type || '').toLowerCase().trim()
  const visibility = String(raw.visibility || '').toLowerCase().trim()
  return (
    msgType === 'arbitration' ||
    raw.is_arbitration === true ||
    visibility === 'staff' ||
    visibility === 'internal'
  )
}

function normalizeMessage(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    id: raw.id ?? `${raw.created_at || Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: String(raw.type || raw.message_type || 'message').toLowerCase(),
    isArbitration: isArbitrationMessage(raw),
    body: raw.body ?? raw.message ?? raw.content ?? '',
    attachmentUrl:
      raw.signed_attachment_url ??
      raw.signed_url ??
      raw.temporary_url ??
      raw.attachment_url ??
      raw.photo_url ??
      raw.attachment ??
      raw.attachment_path ??
      null,
    senderId: raw.sender_id ?? raw.user_id ?? raw.sender?.id ?? null,
    senderName: raw.sender_name ?? raw.sender?.name ?? raw.user?.name ?? 'Participant',
    senderRole: raw.sender_role ?? raw.sender?.role ?? raw.user?.role ?? 'user',
    createdAt: raw.created_at ?? new Date().toISOString(),
  }
}

export default function OrderChatPanel({
  orderId,
  orderRef,
  currentUser,
  title = 'Messagerie d\'intervention',
  onClose,
  onUnreadCountChange,
}) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [draft, setDraft] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [connectionMode, setConnectionMode] = useState('polling_fallback')
  const [unreadIncoming, setUnreadIncoming] = useState(0)

  const bottomRef = useRef(null)
  const fileInputRef = useRef(null)

  const canViewArbitration = isStaffArbitrator(currentUser)

  const fetchMessages = useCallback(async ({ silent = false } = {}) => {
    if (!orderId) return
    if (!silent) setLoading(true)
    try {
      const res = await api.get(`/orders/${orderId}/messages`)
      const rawList = Array.isArray(res) ? res : (res?.messages || res?.data || [])
      const normalized = rawList
        .map(normalizeMessage)
        .filter((m) => Boolean(m) && (canViewArbitration || !m.isArbitration))
      setMessages(normalized)
      markOrderMessagesRead(orderId, normalized)
      setUnreadIncoming(0)
      onUnreadCountChange?.(orderId, 0)
      setErrorMsg('')
    } catch (err) {
      if (!silent) {
        setErrorMsg(err?.message || 'Impossible de charger les échanges pour cette commande.')
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [orderId, onUnreadCountChange, canViewArbitration])

  useEffect(() => {
    if (!orderId) return
    fetchMessages()

    const unsubscribe = subscribeOrderRealtime(orderId, {
      onModeChange: (mode) => setConnectionMode(mode),
      onPollFallback: () => fetchMessages({ silent: true }),
      onMessageSent: (payload) => {
        const incoming = normalizeMessage(payload?.message || payload)
        if (!incoming) return
        // #107 : Masquer strictement tout message d'arbitrage aux rôles client/artisan
        if (!canViewArbitration && incoming.isArbitration) return
        setMessages((prev) => {
          if (prev.some((m) => String(m.id) === String(incoming.id))) return prev
          const updated = [...prev, incoming]
          markOrderMessagesRead(orderId, updated)
          return updated
        })
        onUnreadCountChange?.(orderId, 0)
      },
    })

    return () => {
      unsubscribe()
    }
  }, [orderId, fetchMessages, onUnreadCountChange, canViewArbitration])

  useEffect(() => {
    if (bottomRef.current && typeof bottomRef.current.scrollIntoView === 'function') {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length])

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    }
  }, [photoPreviewUrl])

  const handleSelectPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    setPhotoFile(file)
    setPhotoPreviewUrl(URL.createObjectURL(file))
  }

  const clearPhoto = () => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    setPhotoFile(null)
    setPhotoPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!orderId || (!draft.trim() && !photoFile)) return

    setSending(true)
    setErrorMsg('')
    try {
      let res
      if (photoFile) {
        const formData = new FormData()
        formData.append('body', draft.trim() || 'Photo jointe')
        formData.append('message', draft.trim() || 'Photo jointe')
        formData.append('photo', photoFile)
        res = await api.post(`/orders/${orderId}/messages`, formData)
      } else {
        res = await api.post(`/orders/${orderId}/messages`, {
          body: draft.trim(),
          message: draft.trim(),
        })
      }

      const created = normalizeMessage(res?.message || res?.data || res)
      if (created && created.body) {
        setMessages((prev) => {
          if (prev.some((m) => String(m.id) === String(created.id))) return prev
          const next = [...prev, created]
          markOrderMessagesRead(orderId, next)
          return next
        })
      } else {
        await fetchMessages({ silent: true })
      }

      setDraft('')
      clearPhoto()
    } catch (err) {
      setErrorMsg(err?.message || "Échec de l'envoi du message.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-lg flex flex-col overflow-hidden text-left">
      {/* Header */}
      <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold truncate">{title}</h3>
              {unreadIncoming > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                  {unreadIncoming} non lu{unreadIncoming > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 font-mono truncate">
              Commande #{orderRef || orderId}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${
            connectionMode === 'reverb'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'bg-slate-800 text-slate-300 border border-slate-700'
          }`}>
            {connectionMode === 'reverb' ? (
              <>
                <Wifi className="w-3 h-3" /> Temps réel
              </>
            ) : (
              <>
                <RefreshCw className="w-3 h-3" /> Sync auto
              </>
            )}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le chat"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Security Banner */}
      <div className="px-4 py-2 bg-orange-50/70 border-b border-orange-100 flex items-center gap-2 text-[11px] font-semibold text-orange-800">
        <ShieldCheck className="w-3.5 h-3.5 text-orange-600 shrink-0" />
        <span>Canal sécurisé Client, Artisan et Support GoRéparr.</span>
      </div>

      {/* Messages area */}
      <div className="flex-1 max-h-80 min-h-[220px] overflow-y-auto p-4 space-y-3 bg-slate-50/70">
        {loading ? (
          <div className="h-44 flex flex-col items-center justify-center text-xs text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
            <span>Chargement de la conversation...</span>
          </div>
        ) : errorMsg && messages.length === 0 ? (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-44 flex flex-col items-center justify-center text-center px-4 text-xs text-slate-500 space-y-1.5">
            <MessageSquare className="w-8 h-8 text-slate-300" />
            <p className="font-bold text-slate-700">Aucun message pour l'instant</p>
            <p className="text-[11px] text-slate-400">
              Coordonnez l'arrivée, partagez une photo de la panne ou sollicitez l'arbitrage support.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = currentUser?.id && msg.senderId && String(currentUser.id) === String(msg.senderId)
            const roleLabel =
              msg.senderRole === 'support' || msg.senderRole === 'admin'
                ? 'Support GoRéparr'
                : msg.senderRole === 'artisan'
                  ? 'Artisan'
                  : 'Client'

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span className="text-[10px] font-bold text-slate-600">
                    {isOwn ? 'Vous' : msg.senderName}
                  </span>
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-slate-200 text-slate-600">
                    {roleLabel}
                  </span>
                </div>

                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs space-y-2 ${
                    isOwn
                      ? 'bg-slate-900 text-white rounded-br-xs'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs'
                  }`}
                >
                  {msg.body && <p className="whitespace-pre-wrap leading-relaxed">{msg.body}</p>}
                  {msg.attachmentUrl && (
                    <a
                      href={msg.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200/30"
                    >
                      <img
                        src={msg.attachmentUrl}
                        alt="Pièce jointe"
                        className="max-h-44 w-auto object-cover"
                      />
                    </a>
                  )}
                </div>

                <span className="text-[10px] text-slate-400 mt-1 px-1">
                  {msg.createdAt
                    ? new Date(msg.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                    : ''}
                </span>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Inline error */}
      {errorMsg && messages.length > 0 && (
        <div className="px-4 py-2 bg-red-50 border-t border-red-100 text-[11px] font-semibold text-red-700 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Photo preview before send */}
      {photoPreviewUrl && (
        <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={photoPreviewUrl}
              alt="Aperçu pièce jointe"
              className="w-10 h-10 rounded-lg object-cover border border-slate-300"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-slate-800 truncate flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-orange-500" />
                {photoFile?.name || 'Photo sélectionnée'}
              </p>
              <p className="text-[10px] text-slate-500">Prête à être envoyée</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearPhoto}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-white"
            aria-label="Retirer la photo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleSelectPhoto}
          className="hidden"
          aria-label="Joindre une photo"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={sending}
          aria-label="Ajouter une photo"
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0 disabled:opacity-50"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Écrire un message..."
          className="flex-1 min-w-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
        />

        <button
          type="submit"
          disabled={sending || (!draft.trim() && !photoFile)}
          className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>Envoyer</span>
        </button>
      </form>
    </div>
  )
}
