import { useState, useEffect, useCallback } from 'react'
import { api, getToken } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

const READ_NOTIFS_KEY = 'goreparr_read_notifs'
const CLEARED_NOTIFS_KEY = 'goreparr_cleared_notifs'

export function getReadNotificationIds() {
  try {
    return JSON.parse(localStorage.getItem(READ_NOTIFS_KEY) || '[]')
  } catch {
    return []
  }
}

export function markNotificationsAsRead(ids = []) {
  try {
    const existing = getReadNotificationIds()
    const updated = Array.from(new Set([...existing, ...ids]))
    localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(updated))
    window.dispatchEvent(new Event('goreparr:notifs-updated'))
  } catch (err) {
    console.warn('[markNotificationsAsRead] Storage warning:', err)
  }
}

export function getClearedNotificationIds() {
  try {
    return JSON.parse(localStorage.getItem(CLEARED_NOTIFS_KEY) || '[]')
  } catch {
    return []
  }
}

export function clearNotifications(ids = []) {
  try {
    const existing = getClearedNotificationIds()
    const updated = Array.from(new Set([...existing, ...ids]))
    localStorage.setItem(CLEARED_NOTIFS_KEY, JSON.stringify(updated))
    window.dispatchEvent(new Event('goreparr:notifs-updated'))
  } catch (err) {
    console.warn('[clearNotifications] Storage warning:', err)
  }
}

export function clearReadNotificationsHistory() {
  try {
    localStorage.removeItem(READ_NOTIFS_KEY)
    localStorage.removeItem(CLEARED_NOTIFS_KEY)
    window.dispatchEvent(new Event('goreparr:notifs-updated'))
  } catch (err) {
    console.warn('[clearReadNotificationsHistory] Storage warning:', err)
  }
}

export function useDynamicNotifications(pollingIntervalMs = 12000) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loadingNotifs, setLoadingNotifs] = useState(true)

  const fetchNotifications = useCallback(async () => {
    const token = getToken()
    if (!token || !user) {
      setNotifications([])
      setUnreadCount(0)
      setLoadingNotifs(false)
      return
    }

    try {
      const readIds = getReadNotificationIds()
      const clearedIds = getClearedNotificationIds()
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

      // 1. Fetch User / Artisan / Admin Orders
      const orderRes = await api.get('/orders').catch(() => null)
      const orderList = Array.isArray(orderRes) ? orderRes : (orderRes?.orders || orderRes?.requests || orderRes?.data || [])
      
      orderList.forEach((order) => {
        const id = `order-${order.id}`
        const defaultUnread = order.status === 'en_cours' || order.status === 'en_attente' || order.status === 'pending'
        const rawDate = order.timeline?.created_at || order.created_at || order.updated_at || new Date().toISOString()
        const city = order.location?.city || order.city || ''
        const neighborhood = order.location?.neighborhood || order.neighborhood || ''
        const sectorLabel = [city, neighborhood].filter(Boolean).join(' • ')
        const timeSlot = order.schedule?.time_slot || order.time_slot || ''

        newNotifs.push({
          id,
          category: 'orders',
          title: `Intervention #${order.order_ref || order.id} — ${
            order.status === 'en_cours' ? 'En cours' : 
            order.status === 'terminee' ? 'Terminée' : 
            order.status === 'annulee' ? 'Annulée' : 
            user.role === 'artisan' ? 'Nouvelle demande dans votre secteur' : 'Nouvelle commande'
          }`,
          description: `${order.title || order.service_name || 'Dépannage GoRéparr'}${sectorLabel ? ` (${sectorLabel})` : ''}${timeSlot ? ` • Créneau : ${timeSlot}` : ''}`,
          date: rawDate,
          time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          unread: readIds.includes(id) || readIds.includes(`ord-${order.id}`) ? false : defaultUnread,
          type: order.status === 'terminee' ? 'success' : order.status === 'annulee' ? 'danger' : 'info',
          link: getOrderLink(user.role)
        })
      })

      // 2. Fetch Support & Complaints
      const complaintsEndpoint = user.role === 'admin' ? '/admin/complaints' : '/support/complaints'
      const complaintRes = await api.get(complaintsEndpoint).catch(() => null)
      const complaintList = Array.isArray(complaintRes) ? complaintRes : (complaintRes?.complaints || complaintRes?.data || [])

      complaintList.forEach((comp) => {
        const id = `complaint-${comp.id}`
        const hasAdminReply = Boolean(comp.admin_response)
        const defaultUnread = hasAdminReply && comp.status !== 'resolue'
        const rawDate = comp.responded_at || comp.updated_at || comp.created_at || new Date().toISOString()

        if (hasAdminReply) {
          newNotifs.push({
            id,
            category: 'complaints',
            title: `Réponse Support : "${comp.subject || 'Réclamation #' + comp.id}"`,
            description: `Administration : "${comp.admin_response}" (Statut: ${comp.status})`,
            date: rawDate,
            time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
            unread: readIds.includes(id) || readIds.includes(`cmp-resp-${comp.id}`) ? false : defaultUnread,
            type: comp.status === 'resolue' ? 'success' : 'info',
            link: getComplaintLink(user.role)
          })
        } else {
          newNotifs.push({
            id,
            category: 'complaints',
            title: `Réclamation transmise — ${comp.subject || '#' + comp.id}`,
            description: comp.description ? (comp.description.length > 80 ? comp.description.slice(0, 80) + '...' : comp.description) : 'En cours d\'examen par nos équipes.',
            date: rawDate,
            time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
            unread: readIds.includes(id) ? false : false,
            type: 'info',
            link: getComplaintLink(user.role)
          })
        }
      })

      // 3. Fetch Artisan Verification Status (if artisan or client applying)
      if (user.role === 'client' || user.role === 'artisan') {
        const artisanRes = await api.get('/artisan/status').catch(() => null)
        const statusObj = artisanRes?.status || artisanRes
        if (statusObj?.verification_status) {
          const rawDate = statusObj.updated_at || new Date().toISOString()
          if (statusObj.verification_status === 'approved') {
            const id = 'artisan-app'
            newNotifs.push({
              id,
              category: 'artisan',
              title: 'Candidature Artisan Validée',
              description: 'Votre dossier d\'artisan certifié GoRéparr a été approuvé par l\'administration.',
              date: rawDate,
              time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
              unread: readIds.includes(id) ? false : true,
              type: 'success',
              link: '/artisans'
            })
          } else if (statusObj.verification_status === 'rejected') {
            const id = 'artisan-rej'
            newNotifs.push({
              id,
              category: 'artisan',
              title: 'Candidature Artisan Rejetée',
              description: `Motif du refus : "${statusObj.rejection_reason || 'Dossier non conforme'}". Vous pouvez mettre à jour vos pièces justificatives.`,
              date: rawDate,
              time: new Date(rawDate).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
              unread: readIds.includes(id) ? false : true,
              type: 'danger',
              link: '/dashboard/become-artisan'
            })
          } else if (statusObj.verification_status === 'pending') {
            const id = 'artisan-pend'
            newNotifs.push({
              id,
              category: 'artisan',
              title: 'Dossier Artisan en examen',
              description: 'Vos pièces justificatives sont actuellement en cours de vérification par notre équipe de modération.',
              date: rawDate,
              time: 'En cours',
              unread: readIds.includes(id) ? false : false,
              type: 'info',
              link: '/dashboard/become-artisan'
            })
          }
        }
      }

      // Filter out cleared notifications permanently and sort chronologically (most recent first)
      const visibleNotifs = newNotifs
        .filter(n => !clearedIds.includes(n.id) && !clearedIds.includes(`ord-${n.id.replace('order-', '')}`))
        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))

      setNotifications(visibleNotifs)
      const count = visibleNotifs.filter(n => n.unread).length
      setUnreadCount(count)
    } catch (err) {
      console.warn('[useDynamicNotifications] Polling warning:', err)
    } finally {
      setLoadingNotifs(false)
    }
  }, [user])

  const markAllAsRead = useCallback(() => {
    const ids = notifications.map(n => n.id)
    markNotificationsAsRead(ids)
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })))
    setUnreadCount(0)
  }, [notifications])

  const markSingleAsRead = useCallback((id) => {
    markNotificationsAsRead([id])
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
  }, [])

  const clearAllNotifications = useCallback(() => {
    const ids = notifications.map(n => n.id)
    clearNotifications(ids)
    setNotifications([])
    setUnreadCount(0)
  }, [notifications])

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, pollingIntervalMs)

    const handleUpdateEvent = () => fetchNotifications()
    window.addEventListener('goreparr:notifs-updated', handleUpdateEvent)

    return () => {
      clearInterval(interval)
      window.removeEventListener('goreparr:notifs-updated', handleUpdateEvent)
    }
  }, [fetchNotifications, pollingIntervalMs])

  return { 
    notifications, 
    unreadCount, 
    loadingNotifs, 
    refreshNotifications: fetchNotifications,
    markAllAsRead,
    markSingleAsRead,
    clearAllNotifications
  }
}
