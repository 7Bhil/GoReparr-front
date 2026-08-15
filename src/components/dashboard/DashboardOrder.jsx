import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { 
  Wrench, 
  Droplet, 
  Zap, 
  Wind, 
  Lock, 
  Paintbrush, 
  Tv, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Calendar, 
  Upload, 
  ShieldCheck, 
  ChevronRight, 
  ChevronLeft,
  CreditCard,
  Smartphone,
  Banknote,
  Sparkles,
  AlertCircle,
  PhoneCall
} from 'lucide-react'

export default function DashboardOrder() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // Step state: 1 (Category & Urgency), 2 (Details & Location), 3 (Schedule & Preferences), 4 (Summary & Payment), 5 (Success)
  const [currentStep, setCurrentStep] = useState(1)

  // Form states
  const preselectedService = searchParams.get('service') || ''
  const preselectedArtisan = searchParams.get('artisan') || ''

  const [selectedCategory, setSelectedCategory] = useState(preselectedService || 'Plomberie')
  const [urgency, setUrgency] = useState('urgente') // 'urgente' or 'programme'
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('Quartier Haie Vive, Villa 42, Cotonou')
  const [date, setDate] = useState('2026-08-15')
  const [timeSlot, setTimeSlot] = useState('14:00 - 16:00')
  const [paymentMethod, setPaymentMethod] = useState('mobile_money') // 'mobile_money', 'card', 'cash'
  const [submittedOrderId, setSubmittedOrderId] = useState(null)

  const categories = [
    { name: 'Plomberie', desc: 'Fuites d\'eau, canalisation, sanitaires', icon: Droplet, price: '10.000 FCFA', estTime: '15-30 min' },
    { name: 'Électricité', desc: 'Court-circuit, tableau, éclairage', icon: Zap, price: '12.000 FCFA', estTime: '15-30 min' },
    { name: 'Climatisation', desc: 'Entretien, recharge gaz, froid', icon: Wind, price: '15.000 FCFA', estTime: '30-45 min' },
    { name: 'Serrurerie', desc: 'Porte bloquée, changement serrure', icon: Lock, price: '8.000 FCFA', estTime: '15-20 min' },
    { name: 'Peinture', desc: 'Rénovation, retouches murales', icon: Paintbrush, price: '20.000 FCFA', estTime: 'Sur devis' },
    { name: 'Électroménager', desc: 'Réfrigérateur, machine, four', icon: Tv, price: '10.000 FCFA', estTime: '30 min' }
  ]

  const handleCompleteOrder = (e) => {
    e.preventDefault()
    const newId = `GR-2026-${Math.floor(1000 + Math.random() * 9000)}`
    setSubmittedOrderId(newId)
    setCurrentStep(5)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-left">
      {/* Step Indicator Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600">Commander un Dépannage Pro</span>
            <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">Demande d'intervention</h1>
          </div>
          {preselectedArtisan && (
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Artisan sélectionné: {preselectedArtisan}
            </span>
          )}
        </div>

        {/* Progress Bar Steps */}
        {currentStep <= 4 && (
          <div className="grid grid-cols-4 gap-2 text-center text-xs font-semibold">
            {[
              { num: 1, title: '1. Service' },
              { num: 2, title: '2. Détails' },
              { num: 3, title: '3. Planning' },
              { num: 4, title: '4. Confirmation' }
            ].map(step => (
              <div key={step.num} className="relative">
                <div className={`h-2 rounded-full mb-2 transition-all ${
                  currentStep >= step.num ? 'bg-orange-500' : 'bg-slate-100'
                }`} />
                <span className={currentStep >= step.num ? 'text-slate-900 font-bold' : 'text-slate-400'}>
                  {step.title}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STEP 1: CATEGORY & URGENCY */}
      {currentStep === 1 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Type d'intervention</h2>
            <p className="text-xs text-slate-500">Choisissez le domaine de compétence requis pour votre panne</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.name
              const Icon = cat.icon
              return (
                <div
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-orange-500 bg-orange-50/40 shadow-sm'
                      : 'border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isSelected ? 'bg-orange-500 text-white shadow' : 'bg-slate-100 text-slate-700'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {isSelected && <CheckCircle2 className="w-5 h-5 text-orange-600" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{cat.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{cat.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-600">Tarif moyen: {cat.price}</span>
                    <span className="text-slate-400">ETA {cat.estTime}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Urgency Level */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Délai d'intervention désiré</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div 
                onClick={() => setUrgency('urgente')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                  urgency === 'urgente' ? 'border-amber-500 bg-amber-50/50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Urgence Immédiate (&lt; 30 min)</h4>
                  <p className="text-xs text-slate-500">Un artisan en patrouille est dépêché immédiatement.</p>
                </div>
              </div>

              <div 
                onClick={() => setUrgency('programme')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                  urgency === 'programme' ? 'border-orange-500 bg-orange-50/50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Rendez-vous Programmé</h4>
                  <p className="text-xs text-slate-500">Sélectionnez le jour et le créneau horaire idéal.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-md transition-all flex items-center gap-2"
            >
              <span>Continuer (Détails)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DETAILS & LOCATION */}
      {currentStep === 2 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Détails du problème & Adresse</h2>
            <p className="text-xs text-slate-500">Fournissez des détails pour aider l'artisan à préparer ses outils</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Titre de la panne</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Fuite sous lavabo, prise de courant disjoncte..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Description détaillée</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Précisez le problème, les symptômes ou tout accès particulier (étage, digicode...)"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Adresse de l'intervention</label>
              <div className="relative">
                <MapPin className="w-5 h-5 text-orange-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold text-slate-800"
                />
              </div>
            </div>

            {/* Photo dropzone simulation */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Photos de la panne (Facultatif)</label>
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center bg-slate-50 hover:bg-orange-50/30 transition-colors cursor-pointer">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-700">Cliquez pour joindre une photo</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Format JPG, PNG (Max 5MB)</p>
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between">
            <button
              onClick={() => setCurrentStep(1)}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              onClick={() => setCurrentStep(3)}
              className="px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-md transition-all flex items-center gap-2"
            >
              <span>Continuer (Planning)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: SCHEDULE */}
      {currentStep === 3 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Date et Créneau Horaire</h2>
            <p className="text-xs text-slate-500">Déterminez le moment où l'artisan doit intervenir</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Date souhaitée</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Créneau horaire</label>
              <div className="grid grid-cols-2 gap-2">
                {['08:00 - 10:00', '10:00 - 12:00', '14:00 - 16:00', '16:00 - 18:00'].map(slot => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                      timeSlot === slot ? 'bg-orange-500 text-white border-orange-500 shadow' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              onClick={() => setCurrentStep(2)}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              onClick={() => setCurrentStep(4)}
              className="px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-md transition-all flex items-center gap-2"
            >
              <span>Continuer (Paiement)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: SUMMARY & PAYMENT */}
      {currentStep === 4 && (
        <form onSubmit={handleCompleteOrder} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">Résumé & Mode de Paiement</h2>
            <p className="text-xs text-slate-500">Vérifiez votre demande avant confirmation. Aucun débit immédiat n'est effectué avant l'intervention.</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Service sélectionné:</span>
              <span className="font-bold text-slate-900">{selectedCategory} ({urgency === 'urgente' ? 'Urgence <30m' : 'Programmé'})</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Adresse:</span>
              <span className="font-bold text-slate-900">{address}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Date & Heure:</span>
              <span className="font-bold text-slate-900">{date} à {timeSlot}</span>
            </div>
            <div className="pt-3 border-t border-slate-200 flex justify-between text-sm">
              <span className="font-bold text-slate-700">Estimatif intervention:</span>
              <span className="font-extrabold text-orange-600 text-base">15.000 FCFA</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">Mode de paiement préféré</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'mobile_money', label: 'Mobile Money (MTN / Moov)', icon: Smartphone },
                { id: 'card', label: 'Carte Bancaire (Visa/Mastercard)', icon: CreditCard },
                { id: 'cash', label: 'Espèces (Après intervention)', icon: Banknote }
              ].map(pay => (
                <div
                  key={pay.id}
                  onClick={() => setPaymentMethod(pay.id)}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3 ${
                    paymentMethod === pay.id ? 'border-orange-500 bg-orange-50/40' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <pay.icon className={`w-5 h-5 ${paymentMethod === pay.id ? 'text-orange-600' : 'text-slate-500'}`} />
                  <span className="text-xs font-bold text-slate-800">{pay.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-xs font-semibold">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Garantie GoRéparr: Si la réparation n'est pas satisfaisante, l'intervention est révisée gratuitement.</span>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              type="submit"
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 transition-all flex items-center gap-2"
            >
              <Wrench className="w-4 h-4" />
              <span>Confirmer la commande</span>
            </button>
          </div>
        </form>
      )}

      {/* STEP 5: SUCCESS CONFIRMATION */}
      {currentStep === 5 && (
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200/80 shadow-lg text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center ring-8 ring-emerald-50">
            <CheckCircle2 className="w-10 h-10 animate-bounce" />
          </div>

          <div>
            <span className="text-xs font-mono font-bold text-slate-400">Commande #{submittedOrderId}</span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-1">Demande d'intervention envoyée !</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto mt-2 leading-relaxed">
              Votre artisan est en cours d'assignation. Vous recevrez une notification par SMS et dans votre tableau de bord dès sa prise en charge.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 max-w-md mx-auto text-xs text-slate-700 space-y-2 border border-slate-200/70">
            <div className="flex justify-between">
              <span className="text-slate-400">Domaine:</span>
              <span className="font-bold">{selectedCategory}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Lieu:</span>
              <span className="font-bold">{address}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Temps estimé d'arrivée:</span>
              <span className="font-bold text-emerald-600">~15 à 30 minutes</span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/dashboard/orders">
              <button className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow transition-all">
                Suivre mes interventions
              </button>
            </Link>
            <Link to="/dashboard">
              <button className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all">
                Retour au tableau de bord
              </button>
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
