import { useState, useEffect, useCallback } from 'react'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { startNotificationWorker } from '@/services/notificationWorker'

const READ_NOTIFS_PREFIX = 'goreparr_read_notifs'
const CLEARED_NOTIFS_PREFIX = 'goreparr_cleared_notifs'
const CACHE_TTL_MS = 15000
const VISIBILITY_REFRESH_MS = 30 * 1000
const WORKER_POLL_INTERVAL_MS = 30 * 1000

let inflightFetch = null
let lastFetchAt = 0
let cachedUserId = null
let cachedNotifs = null

function invalidateNotificationsCache() {
  lastFetchAt = 0
  cachedNotifs = null
}

export function resetNotificationsCacheForTests() {
  inflightFetch = null
  invalidateNotificationsCache()
  cachedUserId = null
}

function resolveUserSuffix(explicitUserId) {
  if (explicitUserId !== undefined && explicitUserId !== null) {
    return String(explicitUserId)
  }
  return 'guest'
}

function getReadKey(userId) {
  return `${READ_NOTIFS_PREFIX}_${resolveUserSuffix(userId)}`
}

function getClearedKey(userId) {
  return `${CLEARED_NOTIFS_PREFIX}_${resolveUserSuffix(userId)}`
}

export function getReadNotificationIds(userId) {
  try {
    return JSON.parse(localStorage.getItem(getReadKey(userId)) || '[]')
  } catch {
    return []
  }
}

export function markNotificationsAsRead(ids = [], userId) {
  try {
    const existing = getReadNotificationIds(userId)
    const updated = Array.from(new Set([...existing, ...ids]))
    localStorage.setItem(getReadKey(userId), JSON.stringify(updated))
    invalidateNotificationsCache()
    window.dispatchEvent(new Event('goreparr:notifs-updated'))
  } catch (err) {
    console.warn('[markNotificationsAsRead] Storage warning:', err)
  }
}

export function getClearedNotificationIds(userId) {
  try {
    return JSON.parse(localStorage.getItem(getClearedKey(userId)) || '[]')
  } catch {
    return []
  }
}

export function clearNotifications(ids = [], userId) {
  try {
    const existing = getClearedNotificationIds(userId)
    const updated = Array.from(new Set([...existing, ...ids]))
    localStorage.setItem(getClearedKey(userId), JSON.stringify(updated))
    invalidateNotificationsCache()
    window.dispatchEvent(new Event('goreparr:notifs-updated'))
  } catch (err) {
    console.warn('[clearNotifications] Storage warning:', err)
  }
}

export function clearReadNotificationsHistory(userId) {
  try {
    localStorage.removeItem(getReadKey(userId))
    localStorage.removeItem(getClearedKey(userId))
    invalidateNotificationsCache()
    window.dispatchEvent(new Event('goreparr:notifs-updated'))
  } catch (err) {
    console.warn('[clearReadNotificationsHistory] Storage warning:', err)
  }
}

export function useDynamicNotifications() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loadingNotifs, setLoadingNotifs] = useState(true)

  const fetchNotifications = useCallback(async (force = false) => {
    if (!user) {
      invalidateNotificationsCache()
      setNotifications([])
      setUnreadCount(0)
      setLoadingNotifs(false)
      return
    }

    if (!force && cachedNotifs && cachedUserId === user.id && (Date.now() - lastFetchAt < CACHE_TTL_MS)) {
      setNotifications(cachedNotifs)
      setUnreadCount(cachedNotifs.filter(n => n.unread).length)
      setLoadingNotifs(false)
      return
    }

    try {
      if (!inflightFetch || cachedUserId !== user.id) {
        const activeUser = user
        cachedUserId = activeUser.id
        inflightFetch = (async () => {
          const readIds = getReadNotificationIds(activeUser.id)
          const clearedIds = getClearedNotificationIds(activeUser.id)
          const newNotifs = []

          const getOrderLink = (role) => {
            if (role === 'admin') return '/go/orders'
            if (role === 'artisan') return '/artisans/requests'
            return '/dashboard/orders'
          }

          const getComplaintLink = (role) => {
            if (role === 'admin') return '/go/complaints'
            if (role === 'artisan') return '/artisans/support'
            return '/dashboard/support'
          }

          // 0. Fetch dedicated backend notifications endpoint if exposed
          const serverNotifRes = await api.get('/notifications').catch(() => null)
          const serverNotifList = Array.isArray(serverNotifRes)
            ? serverNotifRes
            : serverNotifRes?.notifications || serverNotifRes?.data || []

          serverNotifList.forEach((item) => {
            if (!item || !item.id) return
            const id = `srv-${item.id}`
            const stateSignature = `srv-${item.id}-${item.read_at ? 'read' : 'unread'}`
            const isRead = Boolean(item.read_at) || readIds.includes(id) || readIds.includes(stateSignature)
            const rawDate = item.created_at || item.updated_at || new Date().toISOString()
            newNotifs.push({
              id,
              stateSignature,
              category: item.category || 'orders',
              title: item.title || item.data?.title || 'Notification GoRéparr',
              description: item.message || item.body || item.data?.body || '',
              date: rawDate,
              time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
              unread: !isRead,
              type: item.type || 'info',
              link: item.url || item.data?.url || getOrderLink(activeUser.role),
            })
          })

          // 1. Fetch User / Artisan / Admin Orders
          const orderRes = await api.get('/orders?per_page=25').catch(() => null)
          const orderList = Array.isArray(orderRes) ? orderRes : (orderRes?.orders || orderRes?.requests || orderRes?.data || [])
          
          orderList.forEach((order) => {
            const id = `order-${order.id}`
            // Unique state signature to detect if the order has transitioned (status change, date change)
            const stateSignature = `order-${order.id}-${order.status}`
            const rawDate = order.timeline?.created_at || order.created_at || order.updated_at || new Date().toISOString()
            const city = order.location?.city || order.city || ''
            const neighborhood = order.location?.neighborhood || order.neighborhood || ''
            const sectorLabel = [city, neighborhood].filter(Boolean).join(' • ')
            const timeSlot = order.schedule?.time_slot || order.time_slot || ''

            // A notification is read if marked by generic ID or by state-specific signature
            const isRead = readIds.includes(id) || readIds.includes(stateSignature) || readIds.includes(`ord-${order.id}`)

            newNotifs.push({
              id,
              stateSignature,
              category: 'orders',
              title: `Intervention #${order.order_ref || order.id} — ${
                order.status === 'en_cours' ? 'En cours' : 
                order.status === 'terminee' ? 'Terminée' : 
                order.status === 'annulee' ? 'Annulée' : 
                activeUser.role === 'artisan' ? 'Nouvelle demande dans votre secteur' : 'Nouvelle commande'
              }`,
              description: `${order.title || order.service_name || 'Dépannage GoRéparr'}${sectorLabel ? ` (${sectorLabel})` : ''}${timeSlot ? ` • Créneau : ${timeSlot}` : ''}`,
              date: rawDate,
              time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
              unread: !isRead,
              type: order.status === 'terminee' ? 'success' : order.status === 'annulee' ? 'danger' : 'info',
              link: getOrderLink(activeUser.role)
            })
          })

          // 2. Fetch Support & Complaints
          const complaintsEndpoint = ['admin', 'support'].includes(activeUser.role) ? '/admin/complaints' : '/support/complaints'
          const complaintRes = await api.get(complaintsEndpoint).catch(() => null)
          const complaintList = Array.isArray(complaintRes) ? complaintRes : (complaintRes?.complaints || complaintRes?.data || [])

          complaintList.forEach((comp) => {
            const id = `complaint-${comp.id}`
            const stateSignature = `complaint-${comp.id}-${comp.status}-${comp.admin_response ? 'replied' : 'pending'}`
            const hasAdminReply = Boolean(comp.admin_response)
            const rawDate = comp.responded_at || comp.updated_at || comp.created_at || new Date().toISOString()
            const isRead = readIds.includes(id) || readIds.includes(stateSignature) || readIds.includes(`cmp-resp-${comp.id}`)

            if (hasAdminReply) {
              newNotifs.push({
                id,
                stateSignature,
                category: 'complaints',
                title: `Réponse Support : "${comp.subject || 'Réclamation #' + comp.id}"`,
                description: `Administration : "${comp.admin_response}" (Statut: ${comp.status})`,
                date: rawDate,
                time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                unread: !isRead,
                type: comp.status === 'resolue' ? 'success' : 'info',
                link: getComplaintLink(activeUser.role)
              })
            } else {
              newNotifs.push({
                id,
                stateSignature,
                category: 'complaints',
                title: `Réclamation transmise — ${comp.subject || '#' + comp.id}`,
                description: comp.description ? (comp.description.length > 80 ? comp.description.slice(0, 80) + '...' : comp.description) : 'En cours d\'examen par nos équipes.',
                date: rawDate,
                time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                unread: !isRead,
                type: 'info',
                link: getComplaintLink(activeUser.role)
              })
            }
          })

          // 3. Fetch Artisan Verification Status (if artisan or client applying)
          if (activeUser.role === 'client' || activeUser.role === 'artisan') {
            const artisanRes = await api.get('/artisan/status').catch(() => null)
            const statusObj = artisanRes?.status || artisanRes
            if (statusObj?.verification_status) {
              const rawDate = statusObj.updated_at || new Date().toISOString()
              const stateSignature = `artisan-${statusObj.verification_status}`
              const isRead = readIds.includes(stateSignature)

              if (statusObj.verification_status === 'approved') {
                const id = 'artisan-app'
                newNotifs.push({
                  id,
                  stateSignature,
                  category: 'artisan',
                  title: 'Candidature Artisan Validée',
                  description: 'Votre dossier d\'artisan certifié GoRéparr a été approuvé par l\'administration.',
                  date: rawDate,
                  time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                  unread: !isRead,
                  type: 'success',
                  link: '/artisans'
                })
              } else if (statusObj.verification_status === 'rejected') {
                const id = 'artisan-rej'
                newNotifs.push({
                  id,
                  stateSignature,
                  category: 'artisan',
                  title: 'Candidature Artisan Rejetée',
                  description: `Motif du refus : "${statusObj.rejection_reason || 'Dossier non conforme'}". Vous pouvez mettre à jour vos pièces justificatives.`,
                  date: rawDate,
                  time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                  unread: !isRead,
                  type: 'danger',
                  link: '/dashboard/become-artisan'
                })
              } else if (statusObj.verification_status === 'pending') {
                const id = 'artisan-pend'
                newNotifs.push({
                  id,
                  stateSignature,
                  category: 'artisan',
                  title: 'Dossier Artisan en examen',
                  description: 'Vos pièces justificatives sont actuellement en cours de vérification par notre équipe de modération.',
                  date: rawDate,
                  time: 'En cours',
                  unread: false,
                  type: 'info',
                  link: '/dashboard/become-artisan'
                })
              }
            }
          }

          // Filter out cleared notifications permanently, deduplicate by unique id, and sort chronologically
          const seenIds = new Set()
          const visibleNotifs = []
          
          for (const n of newNotifs) {
            if (clearedIds.includes(n.id) || clearedIds.includes(n.stateSignature) || clearedIds.includes(`ord-${n.id.replace('order-', '')}`)) {
              continue
            }
            if (!seenIds.has(n.id)) {
              seenIds.add(n.id)
              visibleNotifs.push(n)
            }
          }

          visibleNotifs.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
          cachedNotifs = visibleNotifs
          lastFetchAt = Date.now()
          return visibleNotifs
        })().finally(() => {
          inflightFetch = null
        })
      }

      const visibleNotifs = await inflightFetch
      setNotifications(visibleNotifs)
      setUnreadCount(visibleNotifs.filter(n => n.unread).length)
    } catch (err) {
      console.warn('[useDynamicNotifications] Polling warning:', err)
    } finally {
      setLoadingNotifs(false)
    }
  }, [user])

  const markAllAsRead = useCallback(() => {
    const ids = notifications.flatMap(n => [n.id, n.stateSignature].filter(Boolean))
    markNotificationsAsRead(ids, user?.id)
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })))
    setUnreadCount(0)
  }, [notifications, user?.id])

  const markSingleAsRead = useCallback((id) => {
    const target = notifications.find(n => n.id === id)
    const idsToMark = [id]
    if (target?.stateSignature) idsToMark.push(target.stateSignature)
    markNotificationsAsRead(idsToMark, user?.id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
  }, [notifications, user?.id])

  const clearAllNotifications = useCallback(() => {
    const ids = notifications.flatMap(n => [n.id, n.stateSignature].filter(Boolean))
    clearNotifications(ids, user?.id)
    setNotifications([])
    setUnreadCount(0)
  }, [notifications, user?.id])

  useEffect(() => {
    fetchNotifications()

    const handleUpdateEvent = () => {
      invalidateNotificationsCache()
      fetchNotifications(true)
    }
    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        if (Date.now() - lastFetchAt >= VISIBILITY_REFRESH_MS) {
          invalidateNotificationsCache()
          fetchNotifications(true)
        }
      }
    }
    const handleServiceWorkerMessage = (event) => {
      if (event?.data?.type === 'GOREPARR_PUSH_RECEIVED') {
        invalidateNotificationsCache()
        fetchNotifications(true)
      }
    }

    let broadcastChannel = null
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        broadcastChannel = new BroadcastChannel('goreparr-notifications')
        broadcastChannel.onmessage = (event) => {
          if (event?.data?.type === 'GOREPARR_PUSH_RECEIVED') {
            invalidateNotificationsCache()
            fetchNotifications(true)
          }
        }
      } catch {
        broadcastChannel = null
      }
    }

    const stopWorker = user
      ? startNotificationWorker({
          intervalMs: WORKER_POLL_INTERVAL_MS,
          onTick: () => {
            invalidateNotificationsCache()
            fetchNotifications(true)
          },
        })
      : () => {}

    window.addEventListener('goreparr:notifs-updated', handleUpdateEvent)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }
    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage)
    }

    return () => {
      stopWorker()
      if (broadcastChannel) {
        try {
          broadcastChannel.close()
        } catch {
          // Ignore
        }
      }
      window.removeEventListener('goreparr:notifs-updated', handleUpdateEvent)
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
      if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
        navigator.serviceWorker.removeEventListener('message', handleServiceWorkerMessage)
      }
    }
  }, [fetchNotifications, user])

  return { 
    notifications, 
    unreadCount, 
    loadingNotifs, 
    refreshNotifications: () => {
      invalidateNotificationsCache()
      return fetchNotifications(true)
    },
    markAllAsRead,
    markSingleAsRead,
    clearAllNotifications
  }
}
