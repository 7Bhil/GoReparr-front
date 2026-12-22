import { useState, useEffect } from 'react'
import { 
  Search, 
  MapPin, 
  Star, 
  BadgeCheck, 
  Wrench, 
  MessageSquare, 
  Phone, 
  Calendar, 
  ShieldCheck, 
  Loader2, 
  X, 
  Filter,
  CheckCircle2,
  Clock
} from 'lucide-react'
import { api } from '@/services/api'
import { ALL_BENIN_COMMUNES } from '@/data/benin'

export default function ArtisanDirectory() {
  const [artisans, setArtisans] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDomain, setSelectedDomain] = useState('all')
  const [selectedCommune, setSelectedCommune] = useState('all')
  const [minRating, setMinRating] = useState('0')
  const [selectedArtisan, setSelectedArtisan] = useState(null)
  const [modalLoading, setModalLoading] = useState(false)

  const domains = [
    { id: 'all', label: 'Tous les métiers' },
    { id: 'batiment', label: 'Bâtiment, Dépannage & Maintenance' },
    { id: 'beaute', label: 'Mode, Beauté & Bien-être' },
    { id: 'entretien', label: 'Entretien & Nettoyage' },
    { id: 'mecanique', label: 'Mécanique & Mobilité' },
    { id: 'electronique', label: 'Électronique & Numérique' },
    { id: 'courses', label: 'Courses & Autres Services' },
  ]

  useEffect(() => {
    fetchArtisans()
  }, [selectedDomain, selectedCommune, minRating])

  const fetchArtisans = async () => {
    setLoading(true)
    try {
      const url = '/public/artisans'
      const params = new URLSearchParams()
      if (searchQuery) params.append('q', searchQuery)
      if (selectedDomain !== 'all') params.append('domain', selectedDomain)
      if (selectedCommune !== 'all') params.append('commune', selectedCommune)
      if (Number(minRating) > 0) params.append('min_rating', minRating)
      
      const queryStr = params.toString()
      const res = await api.get(queryStr ? `${url}?${queryStr}` : url)
      const list = Array.isArray(res) ? res : (res?.data || [])
      const minRatingNum = Number(minRating || 0)
      const filtered = list.filter((art) => {
        const matchesCommune = selectedCommune === 'all'
          || String(art.commune || art.city || '').toLowerCase() === selectedCommune.toLowerCase()
        const artRating = Number(art.rating ?? 5)
        const matchesRating = minRatingNum <= 0 || artRating >= minRatingNum
        return matchesCommune && matchesRating
      })
      setArtisans(filtered)
    } catch (err) {
      console.error('Error fetching artisans directory:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    fetchArtisans()
  }

  const openArtisanProfile = async (artisanId) => {
    setModalLoading(true)
    setSelectedArtisan({ id: artisanId })
    try {
      const res = await api.get(`/public/artisans/${artisanId}`)
      const profile = res?.data || res
      if (profile) {
        setSelectedArtisan(profile)
      }
    } catch (err) {
      console.error('Error fetching artisan public profile:', err)
    } finally {
      setModalLoading(false)
    }
  }

  return (
    <div className="space-y-8 text-left">
      
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-800 text-[11px] font-extrabold tracking-wide uppercase">
              Annuaire & Répertoire Officiel
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 flex items-center gap-2">
              <Wrench className="w-7 h-7 text-orange-500" /> Nos Artisans Certifiés GoRéparr
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
              Recherchez des professionnels qualifiés, vérifiés par l'administration et notés par les clients.
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="pt-2 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom, atelier, métier ou ville (ex: Cotonou, Moto...)"
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs rounded-2xl shadow-md transition-all shrink-0"
          >
            Rechercher
          </button>
        </form>

        {/* Domain Filter Pills + Commune & Note minimale (#72) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {domains.map((dom) => (
              <button
                key={dom.id}
                onClick={() => setSelectedDomain(dom.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                  selectedDomain === dom.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {dom.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
            <div>
              <label htmlFor="directory-commune-filter" className="sr-only">Filtrer par commune</label>
              <select
                id="directory-commune-filter"
                aria-label="Filtrer par commune"
                value={selectedCommune}
                onChange={(e) => setSelectedCommune(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="all">Toutes les communes (77)</option>
                {ALL_BENIN_COMMUNES.map((commune) => (
                  <option key={commune} value={commune}>{commune}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="directory-rating-filter" className="sr-only">Note minimale</label>
              <select
                id="directory-rating-filter"
                aria-label="Note minimale"
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:bg-white focus:outline-none"
              >
                <option value="0">Toutes les notes</option>
                <option value="5">5 étoiles uniquement</option>
                <option value="4">4 étoiles et plus</option>
                <option value="3">3 étoiles et plus</option>
                <option value="2">2 étoiles et plus</option>
                <option value="1">1 étoile et plus</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          Chargement de l'annuaire d'artisans...
        </div>
      ) : artisans.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/90 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 mx-auto flex items-center justify-center">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-slate-900">Aucun artisan trouvé</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Aucun professionnel certifié ne correspond à votre recherche pour le moment. Essayez un autre mot-clé ou filtre.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {artisans.map((artisan) => (
            <div
              key={artisan.id}
              className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white font-black text-base flex items-center justify-center shadow-md">
                      {(artisan.name || 'AP').substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-black text-slate-900">{artisan.name}</h3>
                        <BadgeCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      </div>
                      <p className="text-xs font-extrabold text-orange-600 mt-0.5">
                        {artisan.workshop_name || artisan.trade}
                      </p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                    artisan.is_available ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {artisan.is_available ? 'Disponible' : 'Occupé'}
                  </span>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1 text-slate-400 font-medium">
                      <MapPin className="w-3.5 h-3.5" /> Zone
                    </span>
                    <span className="font-bold text-slate-800">{artisan.city} ({artisan.neighborhood || 'Centre'})</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1 text-slate-400 font-medium">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> Note moyenne
                    </span>
                    <span className="font-extrabold text-amber-600">{artisan.rating} / 5.0</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1 text-slate-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Dépannages
                    </span>
                    <span className="font-bold text-slate-800">{artisan.completed_jobs_count} réalisé(s)</span>
                  </div>
                </div>

                {artisan.latest_reviews && artisan.latest_reviews.length > 0 && (
                  <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-700 flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-orange-500" /> Dernier avis client
                      </span>
                      <span className="text-amber-500 font-extrabold text-[10px] flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline" /> {artisan.latest_reviews[0].rating}/5
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 italic line-clamp-2">
                      "{artisan.latest_reviews[0].comment || 'Prestation professionnelle et rapide.'}"
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={() => openArtisanProfile(artisan.id)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-orange-400" />
                <span>Voir profil & tous les avis</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal Profile Public */}
      {selectedArtisan && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-6 h-6 text-emerald-500" />
                <h2 className="text-lg font-black text-slate-900">Profil d'Artisan Certifié</h2>
              </div>
              <button
                onClick={() => setSelectedArtisan(null)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalLoading ? (
              <div className="py-16 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
                Chargement du profil...
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* Profile Hero */}
                <div className="p-6 rounded-3xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white font-black text-2xl flex items-center justify-center shadow-lg shrink-0">
                    {(selectedArtisan.name || 'AP').substring(0, 2).toUpperCase()}
                  </div>

                  <div className="space-y-1 flex-1">
                    <h3 className="text-xl font-black text-slate-900">{selectedArtisan.name}</h3>
                    <p className="text-xs font-bold text-orange-600">
                      {selectedArtisan.workshop_name || selectedArtisan.trade}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" /> {selectedArtisan.city} ({selectedArtisan.neighborhood})
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-slate-200 text-center shrink-0 space-y-1">
                    <div className="flex items-center justify-center gap-1 text-amber-500 font-extrabold text-sm">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {selectedArtisan.rating} / 5.0
                    </div>
                    <p className="text-[10px] text-slate-400 font-semibold">{selectedArtisan.completed_jobs_count} dépannages réussis</p>
                  </div>
                </div>

                {/* Badges & Details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Expérience</p>
                    <p className="text-xs font-extrabold text-slate-800 mt-1">{selectedArtisan.years_experience || '3'} an(s)</p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Déplacement</p>
                    <p className="text-xs font-extrabold text-slate-800 mt-1">{selectedArtisan.has_home_service ? 'À Domicile' : 'Atelier'}</p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Véhicule</p>
                    <p className="text-xs font-extrabold text-slate-800 mt-1">{selectedArtisan.has_transport ? 'Véhiculé' : 'Non'}</p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Horaires</p>
                    <p className="text-xs font-extrabold text-slate-800 mt-1">{selectedArtisan.working_hours || '08h - 18h'}</p>
                  </div>
                </div>

                {/* Reviews List */}
                <div className="space-y-4">
                  <h4 className="text-sm font-black text-slate-900 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span>Avis & Évaluations des Clients ({selectedArtisan.reviews?.length || 0})</span>
                  </h4>

                  {!selectedArtisan.reviews || selectedArtisan.reviews.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Aucun commentaire écrit pour cet artisan pour le moment.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedArtisan.reviews.map((rev) => (
                        <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900">{rev.client_name}</span>
                            <div className="flex items-center gap-1 text-amber-500 text-xs font-extrabold">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                                />
                              ))}
                            </div>
                          </div>
                          {rev.comment && (
                            <p className="text-xs text-slate-600">{rev.comment}</p>
                          )}
                          <p className="text-[10px] text-slate-400 font-mono">{rev.date}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
