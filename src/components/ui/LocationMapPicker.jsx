import { useEffect, useRef, useState } from 'react'
import { MapPin, ExternalLink, Crosshair } from 'lucide-react'

// Coordonnées par défaut des principales villes du Bénin
const CITY_COORDS = {
  'Cotonou': { lat: 6.3703, lng: 2.3912 },
  'Abomey-Calavi': { lat: 6.4485, lng: 2.3557 },
  'Porto-Novo': { lat: 6.4969, lng: 2.6289 },
  'Parakou': { lat: 9.3372, lng: 2.6303 },
  'Ouidah': { lat: 6.3631, lng: 2.0851 },
  'Bohicon': { lat: 7.1783, lng: 2.0667 },
  'Abomey': { lat: 7.1829, lng: 1.9912 },
  'Natitingou': { lat: 10.3042, lng: 1.3796 },
  'Djougou': { lat: 9.7085, lng: 1.6660 },
  'Lokossa': { lat: 6.6387, lng: 1.7167 },
  'Sèmè-Kpodji': { lat: 6.3667, lng: 2.6167 },
}

export default function LocationMapPicker({ city, coords, onSelectCoords, onAddressFound }) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerInstanceRef = useRef(null)
  const [leafletReady, setLeafletReady] = useState(Boolean(window.L))
  const [reverseLoading, setReverseLoading] = useState(false)

  const defaultCenter = CITY_COORDS[city] || CITY_COORDS['Cotonou']
  const currentLat = coords?.lat || defaultCenter.lat
  const currentLng = coords?.lng || defaultCenter.lng

  // Charger Leaflet dynamiquement depuis CDN si pas encore présent
  useEffect(() => {
    if (window.L) {
      setLeafletReady(true)
      return
    }

    const cssId = 'leaflet-css-cdn'
    if (!document.getElementById(cssId)) {
      const link = document.createElement('link')
      link.id = cssId
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='
      link.crossOrigin = 'anonymous'
      document.head.appendChild(link)
    }

    const scriptId = 'leaflet-js-cdn'
    let script = document.getElementById(scriptId)
    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='
      script.crossOrigin = 'anonymous'
      script.referrerPolicy = 'strict-origin-when-cross-origin'
      script.async = true
      script.onload = () => setLeafletReady(true)
      document.body.appendChild(script)
    } else {
      script.addEventListener('load', () => setLeafletReady(true), { once: true })
    }
  }, [])

  // Reverse geocoding (récupérer le nom du quartier/rue quand l'utilisateur déplace le Pin)
  const fetchReverseAddress = async (lat, lng) => {
    setReverseLoading(true)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`,
        { headers: { 'Accept-Language': 'fr' }, signal: controller.signal }
      )
      if (res.ok) {
        const data = await res.json()
        if (data?.display_name && onAddressFound) {
          const addr = data.address || {}
          const suburb = addr.suburb || addr.neighbourhood || addr.quarter || addr.village || ''
          const road = addr.road || addr.pedestrian || ''
          const cityFound = addr.city || addr.town || addr.state || city || ''
          const formatted = [road, suburb, cityFound].filter(Boolean).join(', ') || data.display_name.split(',').slice(0, 3).join(',')
          onAddressFound({
            formattedAddress: formatted,
            neighborhood: suburb,
            city: cityFound
          })
        }
      }
    } catch {
      // Silencieux si hors-ligne
    } finally {
      clearTimeout(timer)
      setReverseLoading(false)
    }
  }

  // Initialiser la carte Leaflet
  useEffect(() => {
    if (!leafletReady || !mapContainerRef.current || mapInstanceRef.current) return

    const L = window.L
    const map = L.map(mapContainerRef.current, {
      center: [currentLat, currentLng],
      zoom: coords?.lat ? 16 : 13,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    // Icône personnalisée aux couleurs GoRéparr (#FD6D00)
    const customIcon = L.divIcon({
      className: 'custom-goreparr-pin',
      html: `<div style="background:#FD6D00;width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 4px 12px rgba(14,56,100,0.35);">
        <div style="width:10px;height:10px;background:#fff;border-radius:50%;transform:rotate(45deg);"></div>
      </div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
    })

    const marker = L.marker([currentLat, currentLng], {
      draggable: true,
      icon: customIcon,
    }).addTo(map)

    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      onSelectCoords({ lat: pos.lat, lng: pos.lng })
      fetchReverseAddress(pos.lat, pos.lng)
    })

    map.on('click', (e) => {
      const { lat, lng } = e.latlng
      marker.setLatLng([lat, lng])
      onSelectCoords({ lat, lng })
      fetchReverseAddress(lat, lng)
    })

    mapInstanceRef.current = map
    markerInstanceRef.current = marker

    return () => {
      map.remove()
      mapInstanceRef.current = null
      markerInstanceRef.current = null
    }
  }, [leafletReady])

  // Mettre à jour la position du marqueur quand coords ou city change depuis l'extérieur
  useEffect(() => {
    if (!mapInstanceRef.current || !markerInstanceRef.current) return
    if (coords?.lat && coords?.lng) {
      mapInstanceRef.current.setView([coords.lat, coords.lng], 16)
      markerInstanceRef.current.setLatLng([coords.lat, coords.lng])
    } else if (city && CITY_COORDS[city]) {
      const c = CITY_COORDS[city]
      mapInstanceRef.current.setView([c.lat, c.lng], 13)
      markerInstanceRef.current.setLatLng([c.lat, c.lng])
    }
  }, [coords?.lat, coords?.lng, city])

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${currentLat},${currentLng}`

  return (
    <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 shadow-2xs">
      <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-700">
          <Crosshair className="w-4 h-4 text-orange-500 shrink-0" />
          <span>Cliquez sur la carte ou glissez le pointeur orange sur votre maison exacte</span>
        </div>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0E3864] hover:text-orange-600 transition-colors"
        >
          <span>Vérifier sur Google Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div className="relative h-64 w-full bg-slate-200">
        {!leafletReady && (
          <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-500">
            Chargement de la carte interactive...
          </div>
        )}
        <div ref={mapContainerRef} className="h-full w-full z-10" />
      </div>

      <div className="px-4 py-2 bg-white border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
          {coords?.lat && coords?.lng ? (
            <span>Point GPS verrouillé : <strong className="text-slate-800">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</strong></span>
          ) : (
            <span>Déplacez le marqueur sur la carte pour enregistrer la position exacte</span>
          )}
        </span>
        {reverseLoading && (
          <span className="text-orange-600 font-bold animate-pulse">Identification de la rue...</span>
        )}
      </div>
    </div>
  )
}
