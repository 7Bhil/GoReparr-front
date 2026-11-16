import { Link } from 'react-router-dom'
import { 
  Globe, 
  Camera, 
  MessageSquare, 
  MapPin, 
  Phone, 
  Mail, 
  Heart 
} from 'lucide-react'
import siteConfig from '@/config/siteConfig'
import logoIcon from '@/assets/logo-icon.png'

export default function Footer() {
  const categoriesList = siteConfig.categories || []

  return (
    <footer className="bg-[#0E3864] border-t border-slate-700/60 text-white py-16 px-4 sm:px-6 lg:px-8 w-full relative overflow-hidden text-left font-sans">
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:28px_28px] opacity-20 pointer-events-none"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="w-full max-w-7xl mx-auto relative z-10">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          
          {/* Company Bio */}
          <div className="space-y-6">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <img src={logoIcon} alt="GoRéparr Logo" className="h-8 sm:h-9 w-auto object-contain group-hover:scale-105 transition-transform" />
              <span className="text-xl sm:text-2xl font-black tracking-tight text-white">GoRéparr</span>
            </Link>
            <p className="text-slate-400 text-sm leading-relaxed">
              {siteConfig.company?.description || 'La plateforme N°1 de mise en relation entre clients et artisans qualifiés à domicile au Bénin.'}
            </p>
            <div className="flex gap-3">
              <a href={siteConfig.social?.website || '#'} target="_blank" rel="noopener noreferrer" className="bg-slate-800 border border-slate-700 p-2.5 rounded-xl hover:bg-slate-700 hover:text-orange-400 transition-all shadow-md">
                <Globe className="w-4 h-4" />
              </a>
              <a href={siteConfig.social?.instagram || '#'} target="_blank" rel="noopener noreferrer" className="bg-slate-800 border border-slate-700 p-2.5 rounded-xl hover:bg-slate-700 hover:text-orange-400 transition-all shadow-md">
                <Camera className="w-4 h-4" />
              </a>
              <a href={siteConfig.social?.facebook || '#'} target="_blank" rel="noopener noreferrer" className="bg-slate-800 border border-slate-700 p-2.5 rounded-xl hover:bg-slate-700 hover:text-orange-400 transition-all shadow-md">
                <MessageSquare className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Domaines & Services */}
          <div className="space-y-6">
            <h4 className="font-extrabold text-sm text-orange-400 uppercase tracking-wider mb-6">Grands Domaines</h4>
            <ul className="space-y-3 text-slate-300 text-sm font-medium">
              {categoriesList.map((cat, index) => (
                <li key={cat.id || index}>
                  <Link to={`/services?category=${cat.id}`} className="hover:text-orange-400 transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Navigation Rapide */}
          <div className="space-y-6">
            <h4 className="font-extrabold text-sm text-orange-400 uppercase tracking-wider mb-6">Navigation</h4>
            <ul className="space-y-3 text-slate-300 text-sm font-medium">
              <li><Link to="/services" className="hover:text-orange-400 transition-colors">Tous les services</Link></li>
              <li><Link to="/dashboard/become-artisan" className="hover:text-orange-400 transition-colors">Devenir artisan partenaire</Link></li>
              <li><Link to="/tracking" className="hover:text-orange-400 transition-colors">Suivi de commande</Link></li>
              <li><Link to="/dashboard" className="hover:text-orange-400 transition-colors">Espace Client</Link></li>
              <li><Link to="/go" className="hover:text-orange-400 transition-colors">Portail Admin</Link></li>
            </ul>
          </div>

          {/* Coordonnées */}
          <div className="space-y-6">
            <h4 className="font-extrabold text-sm text-orange-400 uppercase tracking-wider mb-6">Contact</h4>
            <div className="space-y-4 text-slate-300 text-sm font-medium">
              <div className="flex items-start gap-3">
                <div className="bg-slate-800 border border-slate-700 p-2 rounded-lg text-orange-400">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                </div>
                <span className="leading-relaxed text-slate-300">{siteConfig.contact?.address || 'Porto-Novo, Bénin'}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-slate-800 border border-slate-700 p-2 rounded-lg text-orange-400">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                </div>
                <span className="text-slate-300">{siteConfig.contact?.phone || '+229 01 46 04 64 06'}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-slate-800 border border-slate-700 p-2 rounded-lg text-orange-400">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                </div>
                <a href={`mailto:${siteConfig.contact?.email || 'support@goreparr.com'}`} className="text-slate-300 hover:text-white transition-colors">
                  {siteConfig.contact?.email || 'support@goreparr.com'}
                </a>
              </div>
            </div>
          </div>

        </div>

        {/* Zones d'intervention SEO Local Bénin */}
        <div className="border-t border-slate-800/80 pt-8 pb-4">
          <p className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-2">
            Zones d'intervention au Bénin :
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">
            Dépannage d'urgence et artisans à domicile à <span className="text-slate-200">Cotonou</span> (Haie Vive, Cadjèhoun, Akpakpa, Fidjrossè, Menontin, Agla, Kouhounou), <span className="text-slate-200">Abomey-Calavi</span> (Godomey, Arconville, Zogbadjè, Tankpè), <span className="text-slate-200">Porto-Novo</span> (Djassin, Ouando, Tokpota), Sèmè-Kpodji, Ouidah et Parakou.
          </p>
        </div>

        {/* Footer Copyright */}
        <div className="border-t border-slate-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-semibold text-slate-400">
            <p className="flex items-center gap-1.5">
              {siteConfig.legalInfo?.copyright || '© 2026 GoRéparr. Tous droits réservés.'}
              <Heart className="w-3.5 h-3.5 text-orange-500 fill-orange-500/20" />
            </p>
            <div className="flex gap-6 text-slate-400">
              <Link to="/services" className="hover:text-white transition-colors">Mentions légales</Link>
              <Link to="/services" className="hover:text-white transition-colors">Politique de confidentialité</Link>
              <Link to="/services" className="hover:text-white transition-colors">CGU</Link>
            </div>
          </div>
        </div>

      </div>
    </footer>
  )
}
