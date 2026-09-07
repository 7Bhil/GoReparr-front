import { useState, useEffect } from 'react'
import { 
  Bell, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Filter, 
  Clock, 
  Trash2, 
  CheckCheck,
  ShoppingBag,
  Briefcase,
  HelpCircle,
  ArrowRight
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { getReadNotificationIds, markNotificationsAsRead, getClearedNotificationIds, clearNotifications } from '@/hooks/useDynamicNotifications'

export default function DashboardNotifications() {
  const { user } = useAuth ? useAuth() : { user: null }
  const [activeTab, setActiveTab] = useState('all') // 'all', 'unread', 'orders', 'complaints', 'artisan'
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  const getOrderLink = (role) => {
    if (role === 'admin') return '/go/orders'
    if (role === 'moderator') return '/moderation/orders'
    if (role === 'artisan') return '/artisans/requests'
    return '/dashboard/orders'
  }

  const getComplaintLink = (role) => {
    if (role === 'admin') return '/go/complaints'
    if (role === 'support') return '/service-client/complaints'
    if (role === 'artisan') return '/artisans/support'
    return '/dashboard/support'
  }

  const fetchNotifications = async () => {
    setLoading(true)
    const list = []
    const readIds = getReadNotificationIds()
    const clearedIds = getClearedNotificationIds()
    const userRole = user?.role || 'client'

    try {
      // 1. Fetch Orders / Requests for notifications
      const ordersEndpoint = userRole === 'artisan' ? '/artisan/requests' : '/orders'
      const ordersRes = await api.get(ordersEndpoint).catch(() => [])
      const orders = Array.isArray(ordersRes) ? ordersRes : (ordersRes?.orders || ordersRes?.requests || ordersRes?.data || [])

      orders.forEach(o => {
        const id = `order-${o.id}`
        if (!clearedIds.includes(id) && !clearedIds.includes(`ord-${o.id}`)) {
          const defaultUnread = o.status === 'en_cours' || o.status === 'en_attente' || o.status === 'pending'
          list.push({
            id,
            category: 'orders',
            title: `Intervention #${o.order_ref || o.id} — ${o.status === 'en_cours' ? 'En cours' : o.status === 'terminee' ? 'Terminée' : 'Nouvelle commande'}`,
            description: `${o.title || o.service_name || 'Dépannage'} — Statut actuel: ${o.status}.`,
            date: o.created_at || new Date().toISOString(),
            unread: readIds.includes(id) || readIds.includes(`ord-${o.id}`) ? false : defaultUnread,
            type: o.status === 'terminee' ? 'success' : o.status === 'annulee' ? 'danger' : 'info',
            link: getOrderLink(userRole)
          })
        }
      })

      // 2. Fetch Artisan Status for application notifications
      if (userRole === 'client' || userRole === 'artisan') {
        const artisanRes = await api.get('/artisan/status').catch(() => null)
        const statusObj = artisanRes?.status || artisanRes
        if (statusObj && statusObj.verification_status) {
          if (statusObj.verification_status === 'approved') {
            const id = 'artisan-app'
            if (!clearedIds.includes(id)) {
              list.push({
                id,
                category: 'artisan',
                title: 'Candidature Artisan Approuvée ! 🎉',
                description: 'Félicitations, votre dossier d\'artisan certifié GoRéparr a été validé par l\'administration.',
                date: statusObj.updated_at || new Date().toISOString(),
                unread: readIds.includes(id) ? false : true,
                type: 'success',
                link: '/artisans'
              })
            }
          } else if (statusObj.verification_status === 'rejected') {
            const id = 'artisan-rej'
            if (!clearedIds.includes(id)) {
              list.push({
                id,
                category: 'artisan',
                title: 'Candidature Artisan Rejetée ❌',
                description: `Motif du refus : "${statusObj.rejection_reason || 'Dossier non conforme'}". Vous pouvez mettre à jour vos pièces.`,
                date: statusObj.updated_at || new Date().toISOString(),
                unread: readIds.includes(id) ? false : true,
                type: 'danger',
                link: '/dashboard/become-artisan'
              })
            }
          }
        }
      }

      // 3. Fetch Support Complaints for response notifications
      const complaintsEndpoint = userRole === 'admin' ? '/admin/complaints' : '/support/complaints'
      const complaintsRes = await api.get(complaintsEndpoint).catch(() => null)
      const complaints = Array.isArray(complaintsRes) ? complaintsRes : (complaintsRes?.complaints || complaintsRes?.data || [])

      complaints.forEach(c => {
        const id = `complaint-${c.id}`
        if (!clearedIds.includes(id) && !clearedIds.includes(`cmp-resp-${c.id}`) && !clearedIds.includes(`cmp-${c.id}`)) {
          if (c.admin_response) {
            const defaultUnread = c.status === 'en_cours' || c.status === 'resolue'
            list.push({
              id,
              category: 'complaints',
              title: `Réponse de l'Administration : "${c.subject}"`,
              description: `Admin : "${c.admin_response}" (Statut: ${c.status})`,
              date: c.responded_at || c.updated_at,
              unread: readIds.includes(id) || readIds.includes(`cmp-resp-${c.id}`) ? false : defaultUnread,
              type: c.status === 'resolue' ? 'success' : 'info',
              link: getComplaintLink(userRole)
            })
          } else {
            list.push({
              id,
              category: 'complaints',
              title: `Réclamation transmise — ${c.subject}`,
              description: `Votre réclamation "${c.subject}" est enregistrée. L'équipe GoRéparr vous répondra sous peu.`,
              date: c.created_at,
              unread: false,
              type: 'info',
              link: getComplaintLink(userRole)
            })
          }
        }
      })

    } catch (err) {
      console.warn('[DashboardNotifications] Error loading notifications:', err.message)
    } finally {
      // Sort by date descending
      list.sort((a, b) => new Date(b.date) - new Date(a.date))
      setNotifications(list)
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [user])

  const markAllAsRead = () => {
    const ids = notifications.map(n => n.id)
    markNotificationsAsRead(ids)
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })))
  }

  const clearAll = () => {
    const ids = notifications.map(n => n.id)
    clearNotifications(ids)
    setNotifications([])
  }

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'unread') return n.unread
    if (activeTab === 'orders') return n.category === 'orders'
    if (activeTab === 'complaints') return n.category === 'complaints'
    if (activeTab === 'artisan') return n.category === 'artisan'
    return true
  })

  const unreadCount = notifications.filter(n => n.unread).length

  return (
    <div className="space-y-6 text-left max-w-5xl mx-auto">
      
      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Bell className="w-6 h-6 text-orange-500" />
            Centre de Notifications
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Consultez toutes vos alertes d'interventions, de candidatures et de réponses à vos réclamations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <CheckCheck className="w-4 h-4 text-emerald-600" /> Tout marquer comme lu
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={clearAll}
              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Effacer
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'all' ? 'bg-orange-500 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Filter className="w-3.5 h-3.5" /> Toutes ({notifications.length})
        </button>

        <button
          onClick={() => setActiveTab('unread')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'unread' ? 'bg-orange-500 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Bell className="w-3.5 h-3.5" /> Non lues ({unreadCount})
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'orders' ? 'bg-orange-500 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" /> Interventions
        </button>

        <button
          onClick={() => setActiveTab('complaints')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'complaints' ? 'bg-orange-500 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" /> Support & Plaintes
        </button>

        <button
          onClick={() => setActiveTab('artisan')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'artisan' ? 'bg-orange-500 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" /> Candidatures
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400 animate-pulse">
            Chargement de vos notifications...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Bell className="w-12 h-12 text-slate-300 mx-auto stroke-1" />
            <p className="text-sm font-bold text-slate-700">Aucune notification à afficher</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Vous n'avez pas de notification correspondant à ce filtre. Les mises à jour relatives à vos dépannages et vos messages s'afficheront ici.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredNotifications.map((notif) => (
              <div 
                key={notif.id}
                className={`p-4 transition-colors flex items-start gap-3.5 ${
                  notif.unread ? 'bg-orange-50/20 hover:bg-orange-50/40' : 'hover:bg-slate-50/60'
                }`}
              >
                {/* Icon */}
                <div className={`p-2.5 rounded-2xl shrink-0 mt-0.5 ${
                  notif.type === 'success' ? 'bg-emerald-100 text-emerald-700' :
                  notif.type === 'danger' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {notif.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> :
                   notif.type === 'danger' ? <AlertTriangle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-xs text-slate-900 flex items-center gap-2">
                      {notif.title}
                      {notif.unread && (
                        <span className="w-2 h-2 bg-orange-500 rounded-full inline-block" />
                      )}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {new Date(notif.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {notif.description}
                  </p>

                  {notif.link && (
                    <Link
                      to={notif.link}
                      onClick={() => markNotificationsAsRead([notif.id])}
                      className="inline-flex items-center gap-1 mt-2.5 text-xs font-bold text-orange-600 hover:text-orange-700 hover:underline"
                    >
                      Voir les détails <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}
