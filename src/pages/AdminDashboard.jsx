import { useState } from 'react'
import { Link } from 'react-router-dom'
import { 
  Wrench, 
  LayoutDashboard, 
  ShoppingBag, 
  Users, 
  UserCheck, 
  Layers, 
  CreditCard, 
  Star, 
  Bell, 
  Settings, 
  TrendingUp, 
  TrendingDown, 
  MapPin, 
  Search, 
  LogOut,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Clock
} from 'lucide-react'

export default function AdminDashboard() {
  const [activeMenu, setActiveMenu] = useState('dashboard')

  const sidebarItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'orders', label: 'Commandes', icon: ShoppingBag, badge: '128' },
    { id: 'artisans', label: 'Artisans', icon: UserCheck, badge: '356' },
    { id: 'users', label: 'Utilisateurs', icon: Users, badge: '2.4k' },
    { id: 'services', label: 'Services', icon: Layers },
    { id: 'payments', label: 'Paiements', icon: CreditCard },
    { id: 'reviews', label: 'Avis', icon: Star },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: '4' },
    { id: 'settings', label: 'Paramètres', icon: Settings },
  ]

  const kpis = [
    { label: 'Commandes aujourd\'hui', value: '128', change: '+12% vs hier', isUp: true, color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-100' },
    { label: 'Artisans actifs', value: '356', change: '+8% vs hier', isUp: true, color: 'text-emerald-600', bgColor: 'bg-emerald-50 border-emerald-100' },
    { label: 'Utilisateurs', value: '2 458', change: '+15% vs hier', isUp: true, color: 'text-purple-600', bgColor: 'bg-purple-50 border-purple-100' },
    { label: 'Revenus aujourd\'hui', value: '487 500 FCFA', change: '+10% vs hier', isUp: true, color: 'text-orange-600', bgColor: 'bg-orange-50 border-orange-100' }
  ]

  const recentActivity = [
    { title: 'Nouvelle commande', desc: 'Dépannage Moto - Akpakpa', time: '10:30', type: 'order' },
    { title: 'Artisan connecté', desc: 'Koffi A. Marius', time: '10:25', type: 'user' },
    { title: 'Paiement reçu', desc: 'Commande #GR4578', time: '10:20', type: 'payment' },
    { title: 'Nouvel utilisateur inscrit', desc: 'Paul Hounkpatin', time: '10:15', type: 'user' },
    { title: 'Avis ajouté', desc: 'Dépannage Auto ★★★★★', time: '10:10', type: 'review' }
  ]

  const notifications = [
    { title: 'Nouvelle commande reçue', time: 'Il y a 2 min', type: 'info' },
    { title: 'Artisan en retard', desc: 'Vérifier la commande #GR4567', time: 'Il y a 15 min', type: 'alert' },
    { title: 'Paiement échoué', desc: 'Commande #GR4566', time: 'Il y a 30 min', type: 'warning' },
    { title: 'Nouveau message', desc: 'De Koffi A. Marius', time: 'Il y a 45 min', type: 'info' }
  ]

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-800 text-left font-sans antialiased">
      
      {/* Dark Sidebar */}
      <aside className="w-64 bg-[#0F172A] text-white flex flex-col justify-between border-r border-slate-800 shrink-0 sticky top-0 h-screen">
        <div>
          {/* Logo Header */}
          <div className="h-20 flex items-center px-6 border-b border-slate-800">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
                <Wrench className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Go<span className="text-orange-500">Réparr</span>
              </span>
            </Link>
          </div>

          {/* Navigation Menu */}
          <nav className="p-4 space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Administration</p>
            {sidebarItems.map(item => {
              const Icon = item.icon
              const active = activeMenu === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveMenu(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
                    active 
                      ? 'bg-slate-800 text-orange-400 font-bold border-l-4 border-orange-500 pl-3' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-orange-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      active ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <Link to="/" className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors text-xs font-semibold">
            <span>Quitter l'administration</span>
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar */}
        <header className="h-20 bg-white border-b border-slate-200/80 px-8 flex items-center justify-between sticky top-0 z-30">
          <h1 className="text-xl font-extrabold text-slate-900">TABLEAU DE BORD ADMINISTRATEUR</h1>
          
          <div className="flex items-center gap-4">
            <div className="relative w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Rechercher..."
                className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="w-9 h-9 rounded-xl bg-orange-500 text-white font-bold text-xs flex items-center justify-center">
                AD
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Admin GoRéparr</p>
                <p className="text-[10px] text-slate-400">Super Administrateur</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-8 space-y-8 max-w-7xl w-full mx-auto">
          
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {kpis.map((kpi, idx) => (
              <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                <p className="text-2xl font-extrabold text-slate-900 mt-2">{kpi.value}</p>
                <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{kpi.change}</span>
                </p>
              </div>
            ))}
          </div>

          {/* Charts & Map Grid Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Evolution des commandes (Line Chart simulation) */}
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">Évolution des commandes</h3>
                <span className="text-xs text-slate-400 font-semibold border px-2 py-1 rounded-lg">7 jours ▼</span>
              </div>
              
              <div className="h-40 flex items-end justify-between pt-6 px-2 border-b border-slate-100">
                {[
                  { day: 'Lun', val: '40%' },
                  { day: 'Mar', val: '65%' },
                  { day: 'Mer', val: '35%' },
                  { day: 'Jeu', val: '80%' },
                  { day: 'Ven', val: '50%' },
                  { day: 'Sam', val: '95%' },
                  { day: 'Dim', val: '75%' }
                ].map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2 flex-1">
                    <div className="w-full max-w-[20px] bg-gradient-to-t from-orange-500 to-amber-400 rounded-t-lg transition-all" style={{ height: item.val }}></div>
                    <span className="text-[10px] text-slate-400 font-bold">{item.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Répartition par service (Donut Chart simulation) */}
            <div className="lg:col-span-3 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Répartition par service</h3>
              
              <div className="space-y-2 text-xs">
                {[
                  { name: 'Dépannage Moto', pct: '35%', color: 'bg-orange-500' },
                  { name: 'Dépannage Auto', pct: '20%', color: 'bg-blue-500' },
                  { name: 'Électricien', pct: '15%', color: 'bg-amber-500' },
                  { name: 'Plomberie', pct: '10%', color: 'bg-cyan-500' },
                  { name: 'Ménage', pct: '10%', color: 'bg-purple-500' },
                  { name: 'Autres', pct: '10%', color: 'bg-slate-400' }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${item.color}`}></span>
                      <span className="text-slate-600 font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-900">{item.pct}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Carte des interventions (Porto-Novo Cluster Map Simulation) */}
            <div className="lg:col-span-4 bg-slate-900 rounded-3xl p-6 border border-slate-800 shadow-lg text-white space-y-4 relative overflow-hidden flex flex-col justify-between">
              <h3 className="font-bold text-white text-sm">Carte des interventions</h3>
              
              <div className="relative h-40 bg-slate-800/80 rounded-2xl border border-slate-700 flex items-center justify-center p-4">
                <span className="text-xs font-bold text-orange-400 absolute top-3 left-3 flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> Porto-Novo
                </span>
                
                {/* Cluster pins */}
                <div className="absolute top-8 left-12 w-8 h-8 rounded-full bg-orange-500/80 text-white font-bold text-xs flex items-center justify-center ring-4 ring-orange-500/30">
                  18
                </div>
                <div className="absolute bottom-6 right-16 w-10 h-10 rounded-full bg-amber-500/80 text-white font-bold text-xs flex items-center justify-center ring-4 ring-amber-500/30">
                  31
                </div>
                <div className="absolute top-14 right-10 w-8 h-8 rounded-full bg-orange-500/80 text-white font-bold text-xs flex items-center justify-center ring-4 ring-orange-500/30">
                  27
                </div>
              </div>
            </div>

          </div>

          {/* Bottom Feed: Activité récente & Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Activité récente */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-sm">Activité récente</h3>
              <div className="divide-y divide-slate-100">
                {recentActivity.map((act, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{act.title}</p>
                      <p className="text-slate-500">{act.desc}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{act.time}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Notifications */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm">Notifications</h3>
                <span className="text-[10px] font-bold text-orange-600 hover:underline cursor-pointer">Tout marquer comme lu</span>
              </div>
              <div className="divide-y divide-slate-100">
                {notifications.map((notif, idx) => (
                  <div key={idx} className="py-3 flex items-start gap-3 text-xs">
                    <Bell className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-bold text-slate-900">{notif.title}</p>
                      {notif.desc && <p className="text-slate-500">{notif.desc}</p>}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{notif.time}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </main>

      </div>

    </div>
  )
}
