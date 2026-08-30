import { useState, useEffect, useCallback } from 'react'
import { api, getToken } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

const READ_NOTIFS_KEY = 'goreparr_read_notifs'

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

export function clearReadNotificationsHistory() {
  try {
    localStorage.removeItem(READ_NOTIFS_KEY)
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
      const newNotifs = []

      // 1. Fetch User Orders
      if (user.role === 'client' || user.role === 'admin') {
        const orderRes = await api.get('/orders').catch(() => null)
        const orderList = Array.isArray(orderRes) ? orderRes : (orderRes?.orders || orderRes?.data || [])
        
        orderList.slice(0, 5).forEach((order) => {
          const id = `order-${order.id}`
          const defaultUnread = order.status === 'en_cours' || order.status === 'en_attente'
          newNotifs.push({
            id,
            title: `Intervention #${order.id} — ${
              order.status === 'en_cours' ? 'En cours' : 
              order.status === 'terminee' ? 'Terminée' : 
              order.status === 'annulee' ? 'Annulée' : 'En attente'
            }`,
            description: `${order.title || 'Dépannage GoRéparr'} - Statut : ${order.status}`,
            time: 'Actif',
            unread: readIds.includes(id) ? false : defaultUnread,
            type: order.status === 'terminee' ? 'success' : order.status === 'annulee' ? 'danger' : 'info',
            link: user.role === 'admin' ? '/go/orders' : '/dashboard/orders'
          })
        })
      }

      // 2. Fetch Support & Complaints
      const complaintsEndpoint = user.role === 'admin' ? '/admin/complaints' : '/support/complaints'
      const complaintRes = await api.get(complaintsEndpoint).catch(() => null)
      const complaintList = Array.isArray(complaintRes) ? complaintRes : (complaintRes?.complaints || complaintRes?.data || [])

      complaintList.slice(0, 5).forEach((comp) => {
        const id = `complaint-${comp.id}`
        const hasAdminReply = Boolean(comp.admin_response)
        const defaultUnread = hasAdminReply && comp.status !== 'resolue'
        newNotifs.push({
          id,
          title: `Réclamation #${comp.id} — ${hasAdminReply ? 'Réponse reçue 💬' : 'En examen ⏳'}`,
          description: comp.subject || comp.description?.slice(0, 50) || 'Support GoRéparr',
          time: comp.created_at ? new Date(comp.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Récemment',
          unread: readIds.includes(id) ? false : defaultUnread,
          type: hasAdminReply ? 'success' : 'warning',
          link: user.role === 'admin' ? '/go/complaints' : (user.role === 'artisan' ? '/artisans/support' : '/dashboard/support')
        })
      })

      // 3. Fetch Artisan Verification Status (if artisan or client applying)
      if (user.role === 'client' || user.role === 'artisan') {
        const artisanRes = await api.get('/artisan/status').catch(() => null)
        const statusObj = artisanRes?.status || artisanRes
        if (statusObj?.verification_status) {
          if (statusObj.verification_status === 'approved') {
            const id = 'artisan-app'
            newNotifs.push({
              id,
              title: 'Candidature Artisan Validée ! 🎉',
              description: 'Votre dossier d\'artisan certifié GoRéparr a été approuvé.',
              time: 'Récemment',
              unread: readIds.includes(id) ? false : true,
              type: 'success',
              link: '/artisans'
            })
          } else if (statusObj.verification_status === 'pending') {
            const id = 'artisan-pend'
            newNotifs.push({
              id,
              title: 'Dossier Artisan en examen ⏳',
              description: 'Vos pièces justificatives sont actuellement en cours de modération.',
              time: 'En cours',
              unread: readIds.includes(id) ? false : false,
              type: 'info',
              link: '/dashboard/become-artisan'
            })
          }
        }
      }

      setNotifications(newNotifs)
      const count = newNotifs.filter(n => n.unread).length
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
    markSingleAsRead
  }
}
