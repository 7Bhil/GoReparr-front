import { useState } from 'react'
import { 
  UserCheck, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  MapPin, 
  Star, 
  Search, 
  AlertCircle,
  Eye
} from 'lucide-react'

export default function AdminArtisans() {
  const [selectedTab, setSelectedTab] = useState('pending')
  const [searchQuery, setSearchQuery] = useState('')
  const [inspectModal, setInspectModal] = useState(null)

  const pendingArtisans = [
    {
      id: 'ART-9901',
      name: 'Rodrigue Zannou',
      phone: '+229 97 45 67 89',
      domain: 'Bâtiment, Dépannage & Maintenance',
      specialty: 'Électricien Bâtiment',
      location: 'Porto-Novo (Djassin)',
      cni: 'CNI-BJ-2024-99881',
      ifu: '3202488771122',
      status: 'En attente',
      date: 'Inscrit il y a 2 heures'
    },
    {
      id: 'ART-9902',
      name: 'Chantal Dossou',
      phone: '+229 96 11 22 33',
      domain: 'Mode, Beauté & Bien-être',
      specialty: 'Coiffure & Esthétique',
      location: 'Porto-Novo (Ouando)',
      cni: 'CNI-BJ-2024-77441',
      ifu: '3202411223344',
      status: 'En attente',
      date: 'Inscrite il y a 4 heures'
    },
    {
      id: 'ART-9903',
      name: 'Emile Sossou',
      phone: '+229 95 88 99 00',
      domain: 'Mécanique & Mobilité',
      specialty: 'Mécanique Auto & Vulcanisation',
      location: 'Porto-Novo (Tokpota)',
      cni: 'CNI-BJ-2024-55112',
      ifu: '3202455667788',
      status: 'En attente',
      date: 'Inscrit hier'
    }
  ]

  const activeArtisans = [
    {
      id: 'ART-1001',
      name: 'Koffi A. Marius',
      phone: '+229 97 00 11 22',
      domain: 'Bâtiment, Dépannage & Maintenance',
      specialty: 'Plombier & Électricien',
      location: 'Porto-Novo (Avakpa)',
      rating: '4.9 ★ (142 avis)',
      completedJobs: 184,
      status: 'Actif & Certifié'
    },
    {
      id: 'ART-1002',
      name: 'Marc Dossou',
      phone: '+229 96 55 44 33',
      domain: 'Bâtiment, Dépannage & Maintenance',
      specialty: 'Électricité Générale',
      location: 'Calavi (Zogbadjè)',
      rating: '4.8 ★ (98 avis)',
      completedJobs: 112,
      status: 'Actif & Certifié'
    }
  ]

  const handleApprove = (artisanId) => {
    alert(`Artisan ${artisanId} validé et certifié avec succès ! Un SMS de confirmation lui a été envoyé.`)
    setInspectModal(null)
  }

  const handleReject = (artisanId) => {
    alert(`Dossier de l'artisan ${artisanId} rejeté. Un motif de correction lui a été transmis.`)
    setInspectModal(null)
  }

  return (
    <div className="space-y-6 text-left">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Validation & Répertoire des Artisans</h1>
          <p className="text-xs text-slate-500 mt-1">Examinez les pièces d'identité (CNI, IFU) et validez le statut professionnel des partenaires.</p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher nom, CNI..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setSelectedTab('pending')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            selectedTab === 'pending'
              ? 'bg-orange-500 text-white shadow'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span>Dossiers en attente de validation</span>
          <span className="text-[10px] bg-white text-orange-600 px-2 py-0.5 rounded-full font-black">
            {pendingArtisans.length}
          </span>
        </button>

        <button
          onClick={() => setSelectedTab('active')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            selectedTab === 'active'
              ? 'bg-slate-900 text-white shadow'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span>Artisans Actifs & Certifiés ({activeArtisans.length})</span>
        </button>
      </div>

      {/* PENDING ARTISANS TABLE */}
      {selectedTab === 'pending' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Artisan & Réf</th>
                  <th className="p-4">Domaine d'activité</th>
                  <th className="p-4">Localisation</th>
                  <th className="p-4">Documents soumis</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingArtisans.map((artisan) => (
                  <tr key={artisan.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4">
                      <p className="font-extrabold text-slate-900">{artisan.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{artisan.id} &bull; {artisan.phone}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-bold text-slate-800">{artisan.specialty}</p>
                      <span className="text-[10px] text-slate-400 block">{artisan.domain}</span>
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-slate-700 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-orange-500" /> {artisan.location}
                      </p>
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1 w-fit">
                        <ShieldCheck className="w-3 h-3 text-amber-600" /> CNI + IFU soumis
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => setInspectModal(artisan)}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow"
                      >
                        Examiner le dossier
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTIVE ARTISANS TABLE */}
      {selectedTab === 'active' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Artisan Certifié</th>
                  <th className="p-4">Spécialité</th>
                  <th className="p-4">Note & Avis</th>
                  <th className="p-4">Interventions réalisées</th>
                  <th className="p-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeArtisans.map((artisan) => (
                  <tr key={artisan.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4">
                      <p className="font-extrabold text-slate-900">{artisan.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{artisan.id} &bull; {artisan.phone}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-bold text-slate-800">{artisan.specialty}</p>
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        {artisan.rating}
                      </span>
                    </td>
                    <td className="p-4 font-extrabold text-slate-900">
                      {artisan.completedJobs} dépannages
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 w-fit">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {artisan.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INSPECT DOSSIER MODAL */}
      {inspectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-orange-600">Vérification Dossier {inspectModal.id}</span>
                <h3 className="text-lg font-black text-slate-900">{inspectModal.name}</h3>
              </div>
              <button onClick={() => setInspectModal(null)} className="p-1 text-slate-400 hover:text-slate-900">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Domaine:</span>
                  <span className="font-bold text-slate-900">{inspectModal.domain}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Spécialité:</span>
                  <span className="font-bold text-slate-900">{inspectModal.specialty}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Téléphone:</span>
                  <span className="font-bold text-slate-900">{inspectModal.phone}</span>
                </div>
              </div>

              {/* Verified Badges */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl border border-slate-200 bg-emerald-50/50 space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Carte Nationale d'Identité</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">{inspectModal.cni}</p>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 bg-emerald-50/50 space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <span>Numéro IFU Fiscal</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">{inspectModal.ifu}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button 
                onClick={() => handleReject(inspectModal.id)}
                className="px-5 py-2.5 rounded-2xl bg-red-50 text-red-700 border border-red-200 font-bold text-xs hover:bg-red-100"
              >
                Rejeter le dossier
              </button>
              <button 
                onClick={() => handleApprove(inspectModal.id)}
                className="px-6 py-2.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-xs hover:bg-emerald-700 shadow-md flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Valider & Approuver l'artisan</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
