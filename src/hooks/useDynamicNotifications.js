import { useState, useEffect, useCallback } from 'react'
import { api, getToken } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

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
      const newNotifs = []

      // 1. Fetch User Orders
      if (user.role === 'client' || user.role === 'admin') {
        const orderRes = await api.get('/orders').catch(() => null)
        const orderList = Array.isArray(orderRes) ? orderRes : (orderRes?.orders || orderRes?.data || [])
        
        orderList.slice(0, 5).forEach((order) => {
          newNotifs.push({
            id: `order-${order.id}`,
            title: `Intervention #${order.id} — ${
              order.status === 'en_cours' ? 'En cours' : 
              order.status === 'terminee' ? 'Terminée' : 
              order.status === 'annulee' ? 'Annulée' : 'En attente'
            }`,
            description: `${order.title || 'Dépannage GoRéparr'} - Statut : ${order.status}`,
            time: 'Actif',
            unread: order.status === 'en_cours' || order.status === 'en_attente',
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
        const hasAdminReply = Boolean(comp.admin_response)
        newNotifs.push({
          id: `complaint-${comp.id}`,
          title: `Réclamation #${comp.id} — ${hasAdminReply ? 'Réponse reçue 💬' : 'En examen ⏳'}`,
          description: comp.subject || comp.description?.slice(0, 50) || 'Support GoRéparr',
          time: comp.created_at ? new Date(comp.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Récemment',
          unread: hasAdminReply && comp.status !== 'resolue',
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
            newNotifs.push({
              id: 'artisan-app',
              title: 'Candidature Artisan Validée ! 🎉',
              description: 'Votre dossier d\'artisan certifié GoRéparr a été approuvé.',
              time: 'Récemment',
              unread: true,
              type: 'success',
              link: '/artisans'
            })
          } else if (statusObj.verification_status === 'pending') {
            newNotifs.push({
              id: 'artisan-pend',
              title: 'Dossier Artisan en examen ⏳',
              description: 'Vos pièces justificatives sont actuellement en cours de modération.',
              time: 'En cours',
              unread: false,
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

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, pollingIntervalMs)
    return () => clearInterval(interval)
  }, [fetchNotifications, pollingIntervalMs])

  return { notifications, unreadCount, loadingNotifs, refreshNotifications: fetchNotifications }
}
