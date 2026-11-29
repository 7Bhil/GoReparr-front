import React, { useState } from 'react'
import { Helmet } from 'react-helmet-async'
import {
  Building2,
  Home,
  FileCheck2,
  Zap,
  ShieldCheck,
  UserCheck,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  ClipboardCheck,
  FileText,
  Wrench,
  Send,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import Header from './Header'
import Footer from './Footer'
import { api } from '@/services/api'

const PILLARS = [
  {
    icon: FileCheck2,
    title: 'Facturation Normalisée (MECeF)',
    desc: 'Une facture unique en fin de mois, conforme aux exigences comptables et fiscales.',
  },
  {
    icon: Zap,
    title: 'Interventions Garanti-Express',
    desc: "Délai d'intervention sous 2h à 4h pour les urgences (panne électrique, fuite d'eau, clim serveur).",
  },
  {
    icon: ShieldCheck,
    title: 'Artisans Vérifiés & Assurés',
    desc: "Techniciens identifiés, formés et encadrés par un chef d'équipe GoRéparr.",
  },
  {
    icon: UserCheck,
    title: 'Interlocuteur Unique',
    desc: 'Un chargé de compte dédié et un suivi digital des interventions avec photos avant/après.',
  },
]

const PACKS = [
  {
    name: 'Essentiel Pro',
    badge: null,
    idealFor: 'Petits bureaux, boutiques, cabinets',
    preventive: '1 visite / trimestre (entretien clim & contrôle)',
    emergency: 'Sous 24h (tarifs préférentiels)',
    reporting: 'Facture mensuelle groupée',
    cta: 'Choisir ce pack',
  },
  {
    name: 'Sérénité Business',
    badge: 'Recommandé',
    idealFor: 'Hôtels, cliniques, écoles, PME',
    preventive: '1 visite / mois complète',
    emergency: "Sous 4h (main-d'œuvre incluse)",
    reporting: 'Rapport technique mensuel + interlocuteur dédié',
    cta: 'Demander un devis',
  },
  {
    name: 'Sur-Mesure / Multi-sites',
    badge: null,
    idealFor: 'Banques, institutions, grands immeubles',
    preventive: 'Calendrier personnalisé par site',
    emergency: 'Sous 2h + astreinte week-end',
    reporting: 'Tableau de bord dédié + audit annuel',
    cta: 'Contacter la direction',
  },
]

const SAV_BLOCKS = [
  {
    icon: Wrench,
    title: 'SAV Résidences Neuves',
    desc: 'Prise en charge des retouches et réserves post-livraison (plomberie, électricité, finitions) au nom du promoteur.',
  },
  {
    icon: Building2,
    title: 'Gestion Locative Déléguée',
    desc: 'Vos locataires déclarent un incident, nous intervenons après votre validation en un clic.',
  },
  {
    icon: FileText,
    title: "Carnet d'entretien digital",
    desc: 'Historique complet de toutes les réparations effectuées par appartement ou villa.',
  },
]

const STEPS = [
  {
    step: '01',
    icon: ClipboardCheck,
    title: 'Audit technique gratuit',
    desc: 'Un ingénieur GoRéparr visite vos locaux à Cotonou, Calavi ou Porto-Novo pour évaluer votre parc (climatiseurs, tableaux électriques, plomberie).',
  },
  {
    step: '02',
    icon: FileText,
    title: 'Proposition sur-mesure sous 48h',
    desc: 'Vous recevez un contrat clair adapté à la taille de votre structure et à votre budget.',
  },
  {
    step: '03',
    icon: ShieldCheck,
    title: 'Zéro gestion au quotidien',
    desc: 'Nous planifions les entretiens préventifs et intervenons en urgence sur simple appel ou message.',
  },
]

const NEEDS_OPTIONS = [
  'Climatisation',
  'Électricité',
  'Plomberie',
  'Partenariat SAV Immobilier',
  'Autre',
]

const CITIES = [
  'Cotonou',
  'Abomey-Calavi / Godomey',
  'Porto-Novo',
  'Sèmè-Kpodji',
  'Ouidah',
  'Autre',
]

const SIZES = [
  'Moins de 10 clims / petits locaux',
  '10 à 30 clims / immeuble moyen',
  '+30 clims / complexe immobilier',
]

export default function B2BPage() {
  const [activeTab, setActiveTab] = useState('enterprise')
  const [profileType, setProfileType] = useState('enterprise')
  const [organizationName, setOrganizationName] = useState('')
  const [contactName, setContactName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('Cotonou')
  const [needs, setNeeds] = useState(['Climatisation'])
  const [estimatedSize, setEstimatedSize] = useState('')
  const [selectedPack, setSelectedPack] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState('')
  const [submitError, setSubmitError] = useState('')

  const scrollToForm = (presetProfile = null, packName = '') => {
    if (presetProfile) setProfileType(presetProfile)
    if (packName) setSelectedPack(packName)
    const el = document.getElementById('b2b-lead-form')
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const toggleNeed = (need) => {
    setNeeds((prev) =>
      prev.includes(need) ? prev.filter((item) => item !== need) : [...prev, need]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    setSubmitSuccess('')

    if (needs.length === 0) {
      setSubmitError('Veuillez sélectionner au moins un besoin principal.')
      return
    }

    setSubmitting(true)
    try {
      const normalizedPhone = phone.startsWith('+229') ? phone.trim() : `+229${phone.replace(/\s+/g, '')}`
      const res = await api.post('/b2b/leads', {
        profile_type: profileType,
        organization_name: organizationName.trim(),
        contact_name: contactName.trim(),
        phone: normalizedPhone,
        city,
        needs,
        estimated_size: estimatedSize || null,
        selected_pack: selectedPack || null,
      })

      setSubmitSuccess(
        res.message || 'Votre demande a bien été enregistrée. Notre équipe commerciale vous recontacte sous 24h.'
      )
      setOrganizationName('')
      setContactName('')
      setPhone('')
      setEstimatedSize('')
      setSelectedPack('')
    } catch (err) {
      const detail = err?.errors ? Object.values(err.errors).flat().join(' ') : ''
      setSubmitError(detail || err.message || "Une erreur est survenue lors de l'envoi de votre demande.")
    } finally {
      setSubmitting(false)
    }
  }

  const whatsappUrl =
    'https://wa.me/2290197000000?text=' +
    encodeURIComponent(
      'Bonjour GoRéparr Pro, je souhaite discuter d’un contrat de maintenance B2B ou d’un partenariat SAV immobilier.'
    )

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Helmet>
        <title>Offres B2B & Partenariats Immobiliers | GoRéparr Pro Bénin</title>
        <meta
          name="description"
          content="Contrats de maintenance globale (climatisation, électricité, plomberie) pour entreprises et SAV officiel pour promoteurs et agences immobilières au Bénin."
        />
      </Helmet>

      <Header />

      <main className="flex-1 pt-20">
        {/* 1. Hero Section */}
        <section className="bg-[#0E3864] text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto text-center space-y-6">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs sm:text-sm font-semibold tracking-wide text-orange-300">
              <Building2 className="w-4 h-4 text-[#FD6D00]" />
              GoRéparr Pro • Cotonou, Abomey-Calavi &amp; Porto-Novo
            </span>
            <h1 className="text-3xl sm:text-5xl font-black font-heading leading-tight max-w-4xl mx-auto">
              La maintenance de vos locaux et la gestion technique de vos biens immobiliers, sans tracas.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-3xl mx-auto font-sans leading-relaxed">
              Contrats d&apos;entretien préventif pour entreprises et service après-vente (SAV) dédié aux promoteurs et agences immobilières au Bénin.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <button
                type="button"
                onClick={() => scrollToForm()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-orange-600 text-white font-bold text-sm sm:text-base transition-colors shadow-lg"
              >
                <span>Demander un audit gratuit</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm sm:text-base transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>Discuter sur WhatsApp Pro</span>
              </a>
            </div>
          </div>
        </section>

        {/* 2. Les 4 piliers de réassurance */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div
                  key={pillar.title}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#FD6D00] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-heading font-bold text-slate-900 text-base">{pillar.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-600 font-sans leading-relaxed">{pillar.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* 3. Section à onglets : Vos deux offres phares */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
          <div className="text-center space-y-4">
            <h2 className="text-2xl sm:text-4xl font-black font-heading text-[#0E3864]">
              Deux offres conçues pour vos enjeux terrain
            </h2>
            <div className="inline-flex p-1.5 rounded-2xl bg-slate-200/70 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('enterprise')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  activeTab === 'enterprise'
                    ? 'bg-[#0E3864] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0E3864]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Maintenance Entreprises</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('real_estate')}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  activeTab === 'real_estate'
                    ? 'bg-[#0E3864] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0E3864]'
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Promoteurs &amp; Agences (SAV)</span>
              </button>
            </div>
          </div>

          {activeTab === 'enterprise' ? (
            <div className="space-y-8">
              <div className="text-center space-y-2">
                <p className="text-xs sm:text-sm font-semibold text-[#FD6D00] uppercase tracking-wider">
                  Banques &amp; Microfinances • Hôtels &amp; Restaurants • Écoles &amp; Universités • Bureaux &amp; Administrations
                </p>
                <p className="text-sm text-slate-600 font-sans">
                  Domaines couverts : <strong>Froid &amp; Climatisation</strong>, <strong>Électricité générale</strong>, <strong>Plomberie &amp; Sanitaire</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {PACKS.map((pack) => (
                  <div
                    key={pack.name}
                    className={`bg-white rounded-3xl p-7 border flex flex-col justify-between space-y-6 ${
                      pack.badge
                        ? 'border-[#FD6D00] ring-2 ring-orange-100 shadow-md'
                        : 'border-slate-200 shadow-xs'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl font-black font-heading text-[#0E3864]">{pack.name}</h3>
                        {pack.badge && (
                          <span className="px-3 py-1 rounded-full bg-orange-50 text-[#FD6D00] text-xs font-bold">
                            {pack.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Idéal pour : <span className="text-slate-800 normal-case">{pack.idealFor}</span>
                      </p>
                      <ul className="space-y-3 text-sm text-slate-700 font-sans pt-2">
                        <li className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#FD6D00] shrink-0 mt-0.5" />
                          <span><strong>Préventif :</strong> {pack.preventive}</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#FD6D00] shrink-0 mt-0.5" />
                          <span><strong>Urgences :</strong> {pack.emergency}</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#FD6D00] shrink-0 mt-0.5" />
                          <span><strong>Suivi :</strong> {pack.reporting}</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => scrollToForm('enterprise', pack.name)}
                      className={`w-full py-3 rounded-xl font-bold text-sm transition-colors ${
                        pack.badge
                          ? 'bg-[#FD6D00] hover:bg-orange-600 text-white'
                          : 'bg-[#0E3864] hover:bg-slate-900 text-white'
                      }`}
                    >
                      {pack.cta}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-[#FD6D00] uppercase tracking-wider">
                  Promoteurs immobiliers • Syndics de copropriété • Agences de gestion locative
                </p>
                <p className="text-lg sm:text-xl font-heading font-bold text-[#0E3864] max-w-3xl mx-auto">
                  « Livrez vos résidences sereinement, GoRéparr gère la garantie de parfait achèvement et l&apos;entretien quotidien de vos locataires. »
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {SAV_BLOCKS.map((block) => {
                  const Icon = block.icon
                  return (
                    <div key={block.title} className="bg-white rounded-3xl p-7 border border-slate-200 space-y-3">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0E3864] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-lg font-black font-heading text-[#0E3864]">{block.title}</h3>
                      <p className="text-sm text-slate-600 font-sans leading-relaxed">{block.desc}</p>
                    </div>
                  )
                })}
              </div>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => scrollToForm('real_estate', 'Partenariat SAV Immobilier')}
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[#FD6D00] hover:bg-orange-600 text-white font-bold text-sm transition-colors shadow-md"
                >
                  <span>Devenir partenaire immobilier</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 4. Comment ça marche ? (3 étapes) */}
        <section className="bg-white border-y border-slate-200 py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto space-y-10">
            <h2 className="text-2xl sm:text-3xl font-black font-heading text-[#0E3864] text-center">
              Comment ça marche ?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {STEPS.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.step} className="relative bg-slate-50 rounded-2xl p-6 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-black text-[#FD6D00] bg-orange-50 px-2.5 py-1 rounded-lg">
                        ÉTAPE {item.step}
                      </span>
                      <Icon className="w-5 h-5 text-[#0E3864]" />
                    </div>
                    <h3 className="font-heading font-bold text-slate-900 text-base">{item.title}</h3>
                    <p className="text-sm text-slate-600 font-sans leading-relaxed">{item.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* 5. Formulaire de conversion intelligent */}
        <section id="b2b-lead-form" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
            <div className="space-y-2 text-center">
              <h2 className="text-2xl sm:text-3xl font-black font-heading text-[#0E3864]">
                Recevez votre proposition sur-mesure sous 24h
              </h2>
              <p className="text-sm text-slate-600 font-sans">
                Décrivez brièvement votre parc ou votre résidence pour planifier votre audit technique gratuit.
              </p>
              {selectedPack && (
                <p className="inline-block text-xs font-bold text-[#FD6D00] bg-orange-50 px-3 py-1 rounded-full">
                  Offre sélectionnée : {selectedPack}
                </p>
              )}
            </div>

            {submitSuccess && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{submitSuccess}</span>
              </div>
            )}

            {submitError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5 font-sans">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Vous êtes</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={`flex items-center gap-2.5 p-3.5 rounded-xl border cursor-pointer text-sm font-semibold ${profileType === 'enterprise' ? 'border-[#0E3864] bg-slate-50 text-[#0E3864]' : 'border-slate-200 text-slate-600'}`}>
                    <input
                      type="radio"
                      name="profile_type"
                      value="enterprise"
                      checked={profileType === 'enterprise'}
                      onChange={() => setProfileType('enterprise')}
                    />
                    <span>Une Entreprise / Institution</span>
                  </label>
                  <label className={`flex items-center gap-2.5 p-3.5 rounded-xl border cursor-pointer text-sm font-semibold ${profileType === 'real_estate' ? 'border-[#0E3864] bg-slate-50 text-[#0E3864]' : 'border-slate-200 text-slate-600'}`}>
                    <input
                      type="radio"
                      name="profile_type"
                      value="real_estate"
                      checked={profileType === 'real_estate'}
                      onChange={() => setProfileType('real_estate')}
                    />
                    <span>Un Promoteur / Agence Immobilière</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="b2b-org" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nom de la structure *
                  </label>
                  <input
                    id="b2b-org"
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Ex. Hôtel Horizon / Agence ImmoPlus"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0E3864]"
                  />
                </div>
                <div>
                  <label htmlFor="b2b-contact" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nom &amp; Fonction du contact *
                  </label>
                  <input
                    id="b2b-contact"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ex. Marc Dossou - Responsable Maintenance"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0E3864]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="b2b-phone" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Téléphone / WhatsApp (+229) *
                  </label>
                  <input
                    id="b2b-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01 97 00 11 22"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0E3864]"
                  />
                </div>
                <div>
                  <label htmlFor="b2b-city" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ville *
                  </label>
                  <select
                    id="b2b-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0E3864]"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-slate-700 mb-2">Besoin principal *</span>
                <div className="flex flex-wrap gap-2">
                  {NEEDS_OPTIONS.map((need) => {
                    const checked = needs.includes(need)
                    return (
                      <button
                        key={need}
                        type="button"
                        onClick={() => toggleNeed(need)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                          checked
                            ? 'bg-[#0E3864] text-white border-[#0E3864]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {need}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="b2b-size" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Taille estimée (optionnel)
                </label>
                <select
                  id="b2b-size"
                  value={estimatedSize}
                  onChange={(e) => setEstimatedSize(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#0E3864]"
                >
                  <option value="">Sélectionner une estimation...</option>
                  {SIZES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#FD6D00] hover:bg-orange-600 disabled:opacity-60 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors shadow-md"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Recevoir ma proposition sous 24h</span>
              </button>
            </form>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
