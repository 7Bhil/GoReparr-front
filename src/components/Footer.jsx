import { Link } from 'react-router-dom'
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react'
import { siteConfig } from '@/config/siteConfig'
import { useAuth } from '@/context/AuthContext'
import { hasCapability, CAPABILITIES } from '@/auth/permissions'
import BrandMotifPattern from '@/components/ui/BrandMotifPattern'
import logoWhite from '@/assets/logo9.png'

function FacebookIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  )
}

function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function LinkedinIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  )
}

export default function Footer() {
  const { user, isAuthenticated } = useAuth()
  const canAccessWholesaler = isAuthenticated && hasCapability(user, CAPABILITIES.PORTAL_WHOLESALER)
  const phoneDisplay = siteConfig.contact?.phone || '+229 01 43 45 17 50'
  const phoneRaw = siteConfig.contact?.rawPhone || '+2290143451750'
  const whatsappDigits = phoneRaw.replace(/\D/g, '')
  const email = siteConfig.contact?.email || 'support@goreparr.com'
  const address = siteConfig.contact?.address || 'Cotonou & Porto-Novo, Bénin'

  return (
    <footer className="relative bg-[#082544] text-white border-t-[5px] border-[#FD6D00] overflow-hidden font-sans">
      {/* Busola-inspired architectural motif texture, kept subtle */}
      <BrandMotifPattern variant="white" opacity={0.026} size="520px" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-7">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-9 pb-9">
          {/* Col 1: Brand + Socials */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center">
              <img src={logoWhite} alt="GoRéparr" className="h-11 w-auto object-contain" />
            </Link>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-xs">
              Dépannage et artisans certifiés à domicile au Bénin : tarifs officiels en FCFA, Mobile Money vérifié et garantie 30 jours.
            </p>
            <div className="flex items-center gap-2 pt-0.5">
              <a
                href={siteConfig.social?.facebook || '#'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook GoRéparr"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#FD6D00] border border-white/15 flex items-center justify-center text-white transition-colors"
              >
                <FacebookIcon className="w-4 h-4" />
              </a>
              <a
                href={siteConfig.social?.instagram || '#'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram GoRéparr"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#FD6D00] border border-white/15 flex items-center justify-center text-white transition-colors"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
              <a
                href={siteConfig.social?.linkedin || '#'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn GoRéparr"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#FD6D00] border border-white/15 flex items-center justify-center text-white transition-colors"
              >
                <LinkedinIcon className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Col 2: Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white font-heading">
              Plateforme
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm font-medium text-white/75">
              <li><Link to="/services" className="hover:text-[#FD6D00] transition-colors">Prestations &amp; Tarifs</Link></li>
              <li><Link to="/entreprises" className="hover:text-[#FD6D00] transition-colors">Offres Entreprises</Link></li>
              {canAccessWholesaler && (
                <li><Link to="/grossiste" className="hover:text-[#FD6D00] transition-colors">Portail Grossistes</Link></li>
              )}
              <li><Link to="/blog" className="hover:text-[#FD6D00] transition-colors">Blog</Link></li>
              <li><Link to="/tracking" className="hover:text-[#FD6D00] transition-colors">Suivi commande</Link></li>
              <li><Link to="/dashboard/become-artisan" className="hover:text-[#FD6D00] transition-colors">Devenir Artisan</Link></li>
            </ul>
          </div>

          {/* Col 3: Domaines */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white font-heading">
              Domaines
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm font-medium text-white/75">
              <li><Link to="/services?category=batiment" className="hover:text-[#FD6D00] transition-colors">Bâtiment, Plomberie &amp; Froid</Link></li>
              <li><Link to="/services?category=mecanique" className="hover:text-[#FD6D00] transition-colors">Mécanique Auto &amp; Moto</Link></li>
              <li><Link to="/services?category=entretien" className="hover:text-[#FD6D00] transition-colors">Entretien &amp; Ménage</Link></li>
              <li><Link to="/services?category=electronique" className="hover:text-[#FD6D00] transition-colors">Électronique &amp; PC/TV</Link></li>
              <li><Link to="/services?category=beaute" className="hover:text-[#FD6D00] transition-colors">Mode, Beauté &amp; Courses</Link></li>
            </ul>
          </div>

          {/* Col 4: Contact Rapide */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white font-heading">
              Contact rapide
            </h4>
            <div className="space-y-2.5 text-xs sm:text-sm font-medium text-white/80">
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#FD6D00] shrink-0" />
                <span>{address}</span>
              </p>
              <a href={`tel:${phoneRaw}`} className="group flex items-center gap-2.5 hover:text-[#FD6D00] transition-colors tabular-nums">
                <Phone className="w-4 h-4 text-[#FD6D00] shrink-0 gp-anim-phone" />
                <span>{phoneDisplay}</span>
              </a>
              <a href={`mailto:${email}`} className="flex items-center gap-2.5 hover:text-[#FD6D00] transition-colors">
                <Mail className="w-4 h-4 text-[#FD6D00] shrink-0" />
                <span>{email}</span>
              </a>
            </div>
            <div className="pt-1 flex items-center gap-2">
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FD6D00] hover:bg-[#DF5E00] text-white text-xs font-extrabold transition-colors font-heading"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp 7j/7</span>
              </a>
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold transition-colors"
              >
                Espace client
              </Link>
            </div>
          </div>
        </div>

        {/* Concise 1-line Benin Coverage */}
        <div className="border-t border-white/10 py-4 text-xs text-white/65">
          <span className="text-[#FD6D00] font-extrabold font-heading mr-2">Zones actives :</span>
          Cotonou · Abomey-Calavi · Porto-Novo · Sèmè-Kpodji · Ouidah · Parakou
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-white/10 pt-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs font-medium text-white/55">
          <p>{siteConfig.legalInfo?.copyright || '© 2026 GoRéparr Bénin. Tous droits réservés.'}</p>
          <div className="flex items-center gap-5">
            <Link to="/services" className="hover:text-white transition-colors">Mentions légales</Link>
            <Link to="/services" className="hover:text-white transition-colors">Confidentialité</Link>
            <Link to="/services" className="hover:text-white transition-colors">CGU</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
