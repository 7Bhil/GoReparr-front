import { useState } from 'react'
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
import { useDynamicNotifications } from '@/hooks/useDynamicNotifications'
import PushNotificationCard from '@/components/artisan/PushNotificationCard'

export default function DashboardNotifications() {
  const [activeTab, setActiveTab] = useState('all') // 'all', 'unread', 'orders', 'complaints', 'artisan'
  const { 
    notifications, 
    unreadCount, 
    loadingNotifs: loading, 
    markAllAsRead, 
    markSingleAsRead, 
    clearAllNotifications: clearAll 
  } = useDynamicNotifications()

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'unread') return n.unread
    if (activeTab === 'orders') return n.category === 'orders'
    if (activeTab === 'complaints') return n.category === 'complaints'
    if (activeTab === 'artisan') return n.category === 'artisan'
    return true
  })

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

      {/* Activation Web Push Téléphone */}
      <PushNotificationCard />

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
                      onClick={() => markSingleAsRead(notif.id)}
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
