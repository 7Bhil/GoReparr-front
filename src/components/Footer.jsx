import { Mail, Phone, MapPin, Camera, MessageSquare, Globe, Heart } from 'lucide-react'
import siteConfig from '@/config/siteConfig'

export default function Footer() {
  return (
    <footer className="bg-[#0F172A] border-t border-slate-800 text-white py-16 px-4 sm:px-6 lg:px-8 w-full relative overflow-hidden text-left">
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:28px_28px] opacity-20 pointer-events-none"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="w-full max-w-7xl mx-auto relative z-10">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-orange-500 to-amber-600 p-3 rounded-xl shadow-lg shadow-orange-500/20">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white">
                {siteConfig.company.name}
              </h3>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              {siteConfig.company.description}
            </p>
            <div className="flex gap-3">
              <a href={siteConfig.social.website} className="bg-slate-800 border border-slate-700 p-2.5 rounded-xl hover:bg-slate-700 hover:text-orange-400 transition-all shadow-md">
                <Globe className="w-4 h-4" />
              </a>
              <a href={siteConfig.social.instagram} className="bg-slate-800 border border-slate-700 p-2.5 rounded-xl hover:bg-slate-700 hover:text-orange-400 transition-all shadow-md">
                <Camera className="w-4 h-4" />
              </a>
              <a href={siteConfig.social.facebook} className="bg-slate-800 border border-slate-700 p-2.5 rounded-xl hover:bg-slate-700 hover:text-orange-400 transition-all shadow-md">
                <MessageSquare className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="space-y-6">
            <h4 className="font-extrabold text-sm text-orange-400 uppercase tracking-wider mb-6">Services</h4>
            <ul className="space-y-3 text-slate-300 text-sm font-medium">
              {siteConfig.services.slice(0, 5).map((service, index) => (
                <li key={index}>
                  <a href={siteConfig.nav.services} className="hover:text-orange-400 transition-colors">
                    {service.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="font-extrabold text-sm text-orange-400 uppercase tracking-wider mb-6">Entreprise</h4>
            <ul className="space-y-3 text-slate-300 text-sm font-medium">
              <li><a href={siteConfig.nav.about} className="hover:text-orange-400 transition-colors">À propos</a></li>
              <li><a href={siteConfig.nav.careers} className="hover:text-orange-400 transition-colors">Devenir artisan</a></li>
              <li><a href={siteConfig.nav.careers} className="hover:text-orange-400 transition-colors">Carrières</a></li>
              <li><a href={siteConfig.nav.blog} className="hover:text-orange-400 transition-colors">Blog</a></li>
              <li><a href={siteConfig.nav.contact} className="hover:text-orange-400 transition-colors">Contact</a></li>
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="font-extrabold text-sm text-orange-400 uppercase tracking-wider mb-6">Contact</h4>
            <div className="space-y-4 text-slate-300 text-sm font-medium">
              <div className="flex items-start gap-3">
                <div className="bg-slate-800 border border-slate-700 p-2 rounded-lg text-orange-400">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                </div>
                <span className="leading-relaxed text-slate-300">{siteConfig.contact.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-slate-800 border border-slate-700 p-2 rounded-lg text-orange-400">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                </div>
                <span className="text-slate-300">{siteConfig.contact.phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-slate-800 border border-slate-700 p-2 rounded-lg text-orange-400">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                </div>
                <span className="text-slate-300">{siteConfig.contact.email}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-semibold text-slate-400">
            <p className="flex items-center gap-1.5">
              {siteConfig.legalInfo.copyright}
              <Heart className="w-3.5 h-3.5 text-orange-500 fill-orange-500/20" />
            </p>
            <div className="flex gap-6 text-slate-400">
              <a href={siteConfig.legal.mentionsLegales} className="hover:text-white transition-colors">Mentions légales</a>
              <a href={siteConfig.legal.politiqueConfidentialite} className="hover:text-white transition-colors">Politique de confidentialité</a>
              <a href={siteConfig.legal.cgu} className="hover:text-white transition-colors">CGU</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
