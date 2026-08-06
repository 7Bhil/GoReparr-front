import { Link } from 'react-router-dom'
import { Wrench, ArrowRight, Clock, CheckCircle, XCircle, ShoppingBag } from 'lucide-react'

export default function DashboardHome() {
  const userName = 'Jean'
  const stats = [
    { label: 'Missions totales', value: '12', icon: ShoppingBag, color: 'from-blue-500 to-blue-600' },
    { label: 'En cours', value: '2', icon: Clock, color: 'from-orange-500 to-orange-600' },
    { label: 'Terminées', value: '10', icon: CheckCircle, color: 'from-green-500 to-green-600' }
  ]

  const recentOrders = [
    { id: 1, service: 'Plomberie', date: '12 Juin 2024', status: 'en_cours', price: '15.000 FCFA' },
    { id: 2, service: 'Électricité', date: '8 Juin 2024', status: 'termine', price: '25.000 FCFA' },
    { id: 3, service: 'Climatisation', date: '3 Juin 2024', status: 'annule', price: '-' }
  ]

  const getStatusBadge = (status) => {
    const badges = {
      en_cours: { label: 'En cours', bgColor: 'bg-[#F97316]/10', textColor: 'text-[#F97316]', icon: Clock },
      termine: { label: 'Terminé', bgColor: 'bg-[#1E3A5F]/10', textColor: 'text-[#1E3A5F]', icon: CheckCircle },
      annule: { label: 'Annulé', bgColor: 'bg-red-50', textColor: 'text-red-600', icon: XCircle }
    }
    const badge = badges[status] || badges.en_cours
    const Icon = badge.icon
    
    return (
      <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold ${badge.bgColor} ${badge.textColor}`}>
        <Icon className="w-4 h-4" />
        {badge.label}
      </span>
    )
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-br from-[#1E3A5F] via-blue-900 to-[#1E3A5F] rounded-3xl p-8 md:p-12 text-white relative overflow-hidden">
        {/* Geometric pattern overlay */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 right-0 w-96 h-96 border-4 border-white rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-64 h-64 border-4 border-white rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border-4 border-white rotate-45" />
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#F97316]/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl" />
        
        <div className="relative z-10">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold mb-3 tracking-tight">
            Bonjour, {userName} 👋
          </h1>
          <p className="text-lg md:text-xl text-blue-100 mb-8 max-w-lg leading-relaxed">
            Bienvenue sur votre espace client. Prêt à résoudre vos problèmes de maison ?
          </p>
          
          <Link to="/dashboard/order">
            <button className="bg-gradient-to-r from-[#F97316] to-orange-600 hover:from-orange-600 hover:to-[#F97316] text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-orange-500/30 hover:shadow-2xl hover:shadow-orange-500/40 transition-all duration-300 hover:scale-105 flex items-center gap-3">
              <Wrench className="w-6 h-6" />
              Commander un artisan
              <ArrowRight className="w-6 h-6" />
            </button>
          </Link>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-3xl p-6 md:p-8 shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-100">
            <div className={`w-14 h-14 md:w-16 md:h-16 bg-gradient-to-br ${stat.color} rounded-2xl flex items-center justify-center mb-4 shadow-lg`}>
              <stat.icon className="w-7 h-7 md:w-8 md:h-8 text-white" />
            </div>
            <p className="text-3xl md:text-4xl font-extrabold text-[#1E3A5F]">{stat.value}</p>
            <p className="text-sm md:text-base font-medium text-gray-500 mt-2">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Recent Orders Section */}
      <div className="bg-white rounded-3xl shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-100 overflow-hidden">
        <div className="p-6 md:p-8 border-b border-gray-100">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#1E3A5F]">Dernières commandes</h2>
        </div>
        
        <div className="divide-y divide-gray-50">
          {recentOrders.map((order) => (
            <div key={order.id} className="p-6 md:p-8 hover:bg-gray-50/80 transition-all duration-300 cursor-pointer">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 md:gap-6">
                  <div className="w-14 h-14 md:w-16 md:h-16 bg-gradient-to-br from-[#F97316]/10 to-orange-100 rounded-2xl flex items-center justify-center">
                    <Wrench className="w-7 h-7 md:w-8 md:h-8 text-[#F97316]" />
                  </div>
                  <div>
                    <p className="text-lg md:text-xl font-bold text-[#1E3A5F]">{order.service}</p>
                    <p className="text-base text-gray-500 mt-1">{order.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  {getStatusBadge(order.status)}
                  <p className="text-base md:text-lg font-bold text-[#1E3A5F] mt-3">{order.price}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 border-t border-gray-100">
          <Link to="/dashboard/orders" className="text-[#F97316] font-bold hover:underline flex items-center justify-center gap-2 text-lg">
            Voir toutes les commandes
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
