import { useState, useEffect } from 'react'
import { 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  MapPin, 
  Search, 
  UserCheck,
  ExternalLink,
  UserX,
  Star,
  Eye,
  Phone,
  Loader2,
  X
} from 'lucide-react'
import { api } from '@/services/api'

export default function AdminArtisans() {
  const [selectedTab, setSelectedTab] = useState('pending')
  const [searchQuery, setSearchQuery] = useState('')
  const [inspectModal, setInspectModal] = useState(null)
  const [pendingArtisans, setPendingArtisans] = useState([])
  const [activeArtisans, setActiveArtisans] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchArtisans = async () => {
    setLoading(true)
    try {
      const [pendingRes, allRes] = await Promise.all([
        api.get('/admin/artisans/pending').catch(() => ({ artisans: [] })),
        api.get('/admin/artisans').catch(() => ({ artisans: [] }))
      ])

      const pendingList = pendingRes.artisans || pendingRes.data || []
      const allList = allRes.artisans || allRes.data || []

      setPendingArtisans(pendingList)
      setActiveArtisans(allList.filter(a => a.verification_status === 'approved' || a.verification_status === 'approuve'))
    } catch (err) {
      console.warn('[AdminArtisans] Failed to load artisans:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchArtisans()
  }, [])

  const [rejectReasonInput, setRejectReasonInput] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [loadingDoc, setLoadingDoc] = useState(false)
  const [viewingDocUrl, setViewingDocUrl] = useState(null)
  const [docModalTitle, setDocModalTitle] = useState('')

  const handleOpenSecureDocument = async (artisanId, type = 'cni', title = "Pièce d'Identité") => {
    setLoadingDoc(true)
    try {
      const blob = await api.getBlob(`/admin/artisans/${artisanId}/document/${type}`)
      const objectUrl = URL.createObjectURL(blob)
      setViewingDocUrl(objectUrl)
      setDocModalTitle(title)
    } catch (err) {
      alert(err.message || 'Impossible de charger le document sécurisé.')
    } finally {
      setLoadingDoc(false)
    }
  }

  const handleCloseDocModal = () => {
    if (viewingDocUrl) {
      URL.revokeObjectURL(viewingDocUrl)
      setViewingDocUrl(null)
    }
  }

  const handleApproveArtisan = async (artisanId) => {
    try {
      await api.post(`/admin/artisans/${artisanId}/approve`)
      setInspectModal(null)
      setShowRejectForm(false)
      fetchArtisans()
    } catch (err) {
      alert(err.message || "Erreur lors de l'approbation du dossier.")
    }
  }

  const handleDemoteArtisan = async (artisanId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir rétrograder cet artisan au statut Client ?")) return
    try {
      await api.post(`/admin/artisans/${artisanId}/demote`)
      fetchArtisans()
    } catch (err) {
      alert(err.message || "Erreur lors de la rétrogradation.")
    }
  }

  const handleRejectArtisan = async (artisanId) => {
    if (!rejectReasonInput.trim()) {
      alert('Veuillez spécifier le motif du refus pour notifier l\'artisan.')
      return
    }
    try {
      await api.post(`/admin/artisans/${artisanId}/reject`, { reason: rejectReasonInput.trim() })
      setInspectModal(null)
      setShowRejectForm(false)
      setRejectReasonInput('')
      fetchArtisans()
    } catch (err) {
      console.error('Error rejecting artisan:', err)
    }
  }

  const filteredPending = pendingArtisans.filter(a => {
    const name = a.user?.name || a.workshop_name || ''
    const trade = a.trade || a.domain || ''
    return name.toLowerCase().includes(searchQuery.toLowerCase()) || trade.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const filteredActive = activeArtisans.filter(a => {
    const name = a.user?.name || a.workshop_name || ''
    const trade = a.trade || a.domain || ''
    return name.toLowerCase().includes(searchQuery.toLowerCase()) || trade.toLowerCase().includes(searchQuery.toLowerCase())
  })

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
            placeholder="Rechercher nom, spécialité..."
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
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400 animate-pulse">Chargement des dossiers en attente...</div>
          ) : filteredPending.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-extrabold text-slate-700">Aucun dossier en attente de validation</p>
              <p className="text-[11px] text-slate-400">Tous les souscriptions d'artisans sont à jour.</p>
            </div>
          ) : (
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
                  {filteredPending.map((artisan) => (
                    <tr key={artisan.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-4">
                        <p className="font-extrabold text-slate-900">{artisan.user?.name || artisan.workshop_name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">ART-{artisan.id} &bull; {artisan.whatsapp_number || artisan.user?.phone}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-800">{artisan.trade || artisan.domain}</p>
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">{artisan.domain}</span>
                      </td>
                      <td className="p-4">
                        <p className="font-medium text-slate-700 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-orange-500" /> {artisan.city || 'Porto-Novo'} {artisan.neighborhood ? `(${artisan.neighborhood})` : ''}
                        </p>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1 w-fit">
                          <ShieldCheck className="w-3 h-3 text-amber-600" /> IFU: {artisan.ifu_number || 'En cours'}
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
          )}
        </div>
      )}

      {/* ACTIVE ARTISANS TABLE */}
      {selectedTab === 'active' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400 animate-pulse">Chargement de l'annuaire des artisans...</div>
          ) : filteredActive.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs font-extrabold text-slate-700">Aucun artisan actif inscrit pour le moment</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="p-4">Artisan Certifié</th>
                    <th className="p-4">Spécialité</th>
                    <th className="p-4">Ville & Secteur</th>
                    <th className="p-4">Note & Avis</th>
                    <th className="p-4">Interventions</th>
                    <th className="p-4">Statut</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredActive.map((artisan) => (
                    <tr key={artisan.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-4">
                        <p className="font-extrabold text-slate-900">{artisan.user?.name || artisan.workshop_name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">ART-{artisan.id} &bull; {artisan.whatsapp_number || artisan.user?.phone}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-800">{artisan.trade || artisan.domain}</p>
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">{artisan.domain}</span>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-slate-900 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                          <span>{artisan.city || 'Porto-Novo'}</span>
                        </p>
                        <p className="text-[10px] text-slate-500 pl-4.5">
                          {artisan.neighborhood ? `Quartier ${artisan.neighborhood}` : 'Secteur central'}
                        </p>
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 inline-flex items-center gap-1">
                          {artisan.rating || '5.0'} <Star className="w-3 h-3 fill-amber-500 text-amber-500 inline" />
                        </span>
                      </td>
                      <td className="p-4 font-extrabold text-slate-900">
                        {artisan.completed_jobs_count || 0} dépannages
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 w-fit">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Certifié & Actif
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectModal(artisan)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs inline-flex items-center gap-1 transition-colors"
                            title="Voir toutes les informations de l'artisan"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-600" />
                            <span>Détails</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDemoteArtisan(artisan.id)}
                            className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl font-bold text-xs transition-all inline-flex items-center gap-1"
                            title="Rétrograder cet artisan au rôle client"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>Rétrograder</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* INSPECT DOSSIER MODAL */}
      {inspectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-orange-600">Examen de Candidature ART-{inspectModal.id}</span>
                <h3 className="text-lg font-black text-slate-900">{inspectModal.user?.name || inspectModal.workshop_name}</h3>
              </div>
              <button onClick={() => { setInspectModal(null); setShowRejectForm(false); }} className="p-1 text-slate-400 hover:text-slate-900">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* 11 CRITERIA GRID */}
            <div className="space-y-4 text-xs">
              <p className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">11 Critères Professionnels Soumis :</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-slate-400 block text-[10px]">1. Atelier :</span>
                  <span className="font-extrabold text-slate-900">{inspectModal.workshop_name}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">2. Domaine & Spécialité :</span>
                  <span className="font-extrabold text-slate-900">{inspectModal.trade} ({inspectModal.domain})</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">3. WhatsApp :</span>
                  <span className="font-extrabold text-slate-900">{inspectModal.whatsapp_number}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">4 & 5. Localisation :</span>
                  <span className="font-extrabold text-slate-900">{inspectModal.city} ({inspectModal.neighborhood})</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">6. Horaires de travail :</span>
                  <span className="font-extrabold text-slate-900">{inspectModal.working_hours}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">7. Expérience :</span>
                  <span className="font-extrabold text-slate-900">{inspectModal.years_experience}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">8. Moyen de déplacement :</span>
                  <span className={`font-extrabold ${inspectModal.has_transport ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {inspectModal.has_transport ? 'Oui (Moto / Véhicule)' : 'Non'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">9. Intervention à domicile :</span>
                  <span className={`font-extrabold ${inspectModal.has_home_service ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {inspectModal.has_home_service ? 'Oui' : 'Non'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">10. Compte MoMo (Paiements) :</span>
                  <span className="font-extrabold text-amber-600 font-mono">{inspectModal.momo_number}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px]">11. Urgence (24/7) :</span>
                  <span className={`font-extrabold ${inspectModal.has_emergency_service ? 'text-red-600' : 'text-slate-500'}`}>
                    {inspectModal.has_emergency_service ? 'Oui (Urgence 24/7)' : 'Non'}
                  </span>
                </div>
              </div>

              {/* CNI DOCUMENT VIEWER LINK */}
              {inspectModal.cni_path || inspectModal.cni_url ? (
                <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200 flex items-center justify-between text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900 text-xs">Pièce d'Identité Soumise (CNI / Photo / IFU)</p>
                      <p className="text-[11px] text-orange-700 mt-0.5">Consultation sécurisée avec jeton d'authentification</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loadingDoc}
                    onClick={() => handleOpenSecureDocument(inspectModal.id, 'cni', `CNI - ${inspectModal.workshop_name}`)}
                    className="px-3.5 py-1.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {loadingDoc ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Chargement...</span>
                      </>
                    ) : (
                      <>
                        <span>Visualiser</span>
                        <Eye className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-center text-xs">
                  Aucun fichier CNI spécifique joint
                </div>
              )}

              {/* REJECTION REASON INPUT FORM */}
              {showRejectForm && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2 animate-in fade-in duration-200 text-left">
                  <label className="block text-xs font-bold text-red-800">
                    Motif du rejet (Sera transmis comme notification à l'utilisateur) *
                  </label>
                  <textarea
                    rows={3}
                    value={rejectReasonInput}
                    onChange={(e) => setRejectReasonInput(e.target.value)}
                    placeholder="Ex: La pièce d'identité transmise est illisible. Veuillez envoyer un scan clair de votre CNI..."
                    className="w-full p-3 bg-white border border-red-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      onClick={() => setShowRejectForm(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-bold text-xs"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={() => handleRejectArtisan(inspectModal.id)}
                      className="px-4 py-1.5 rounded-lg bg-red-600 text-white font-bold text-xs hover:bg-red-700 shadow"
                    >
                      Confirmer le refus
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ACTION BUTTONS */}
            {!showRejectForm && (
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setInspectModal(null)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200"
                >
                  Fermer
                </button>

                {inspectModal.verification_status !== 'approved' && inspectModal.verification_status !== 'approuve' ? (
                  <>
                    <button
                      onClick={() => setShowRejectForm(true)}
                      className="px-5 py-2.5 rounded-2xl bg-red-50 text-red-700 border border-red-200 font-bold text-xs hover:bg-red-100"
                    >
                      Rejeter le dossier
                    </button>
                    <button
                      onClick={() => handleApproveArtisan(inspectModal.id)}
                      className="px-6 py-2.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-xs hover:bg-emerald-700 shadow-md flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Valider & Approuver l'artisan</span>
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => {
                      const id = inspectModal.id
                      setInspectModal(null)
                      handleDemoteArtisan(id)
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-red-50 text-red-600 border border-red-200 font-bold text-xs hover:bg-red-100 flex items-center gap-1.5"
                  >
                    <UserX className="w-4 h-4" />
                    <span>Rétrograder en Client</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECURE DOCUMENT VIEWER MODAL */}
      {viewingDocUrl && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={handleCloseDocModal}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-400" /> {docModalTitle || "Document Sécurisé"}
              </span>
              <button
                type="button"
                onClick={handleCloseDocModal}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center min-h-[300px] max-h-[75vh] overflow-auto">
              <iframe
                src={viewingDocUrl}
                title="Document CNI"
                className="w-full h-[65vh] rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div className="px-5 py-3 bg-white border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={handleCloseDocModal}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
