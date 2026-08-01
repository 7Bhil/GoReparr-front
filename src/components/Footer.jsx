import { Mail, Phone, MapPin, Camera, MessageSquare, Globe, Send, Heart } from 'lucide-react'
import siteConfig from '@/config/siteConfig'

export default function Footer() {
  return (
    <footer className="bg-gradient-to-br from-secondary via-blue-900 to-secondary text-white py-16 px-4 sm:px-6 lg:px-8 w-full relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-orange-500/10"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl"></div>
      
      <div className="w-full max-w-7xl mx-auto relative">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-primary to-orange-600 p-3 rounded-xl shadow-lg shadow-orange-500/30">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold">
                {siteConfig.company.name}
              </h3>
            </div>
            <p className="text-gray-300 text-base leading-relaxed">
              {siteConfig.company.description}
            </p>
            <div className="flex gap-4">
              <a href={siteConfig.social.website} className="bg-white/10 p-3 rounded-xl hover:bg-white/20 transition-all duration-300 hover:scale-110 shadow-lg">
                <Globe className="w-5 h-5" />
              </a>
              <a href={siteConfig.social.instagram} className="bg-white/10 p-3 rounded-xl hover:bg-white/20 transition-all duration-300 hover:scale-110 shadow-lg">
                <Camera className="w-5 h-5" />
              </a>
              <a href={siteConfig.social.facebook} className="bg-white/10 p-3 rounded-xl hover:bg-white/20 transition-all duration-300 hover:scale-110 shadow-lg">
                <MessageSquare className="w-5 h-5" />
              </a>
            </div>
          </div>

          <div className="space-y-6">
            <h4 className="font-bold text-lg text-primary mb-6">Services</h4>
            <ul className="space-y-4 text-gray-300 text-base">
              {siteConfig.services.slice(0, 5).map((service, index) => (
                <li key={index}>
                  <a href={siteConfig.nav.services} className="hover:text-white transition-colors hover:translate-x-2 inline-block">
                    {service.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="font-bold text-lg text-primary mb-6">Entreprise</h4>
            <ul className="space-y-4 text-gray-300 text-base">
              <li><a href={siteConfig.nav.about} className="hover:text-white transition-colors hover:translate-x-2 inline-block">À propos</a></li>
              <li><a href={siteConfig.nav.careers} className="hover:text-white transition-colors hover:translate-x-2 inline-block">Devenir artisan</a></li>
              <li><a href={siteConfig.nav.careers} className="hover:text-white transition-colors hover:translate-x-2 inline-block">Carrières</a></li>
              <li><a href={siteConfig.nav.blog} className="hover:text-white transition-colors hover:translate-x-2 inline-block">Blog</a></li>
              <li><a href={siteConfig.nav.contact} className="hover:text-white transition-colors hover:translate-x-2 inline-block">Contact</a></li>
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="font-bold text-lg text-primary mb-6">Contact</h4>
            <div className="space-y-4 text-gray-300 text-base">
              <div className="flex items-start gap-4">
                <div className="bg-primary/20 p-2 rounded-lg">
                  <MapPin className="w-5 h-5 text-primary flex-shrink-0" />
                </div>
                <span className="leading-relaxed">{siteConfig.contact.address}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-primary/20 p-2 rounded-lg">
                  <Phone className="w-5 h-5 text-primary flex-shrink-0" />
                </div>
                <span>{siteConfig.contact.phone}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="bg-primary/20 p-2 rounded-lg">
                  <Mail className="w-5 h-5 text-primary flex-shrink-0" />
                </div>
                <span>{siteConfig.contact.email}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-gray-400 text-base flex items-center gap-2">
              {siteConfig.legalInfo.copyright}
              <Heart className="w-4 h-4 text-primary" />
            </p>
            <div className="flex gap-8 text-gray-400 text-base">
              <a href={siteConfig.legal.mentionsLegales} className="hover:text-white transition-colors hover:translate-y-[-2px] inline-block">Mentions légales</a>
              <a href={siteConfig.legal.politiqueConfidentialite} className="hover:text-white transition-colors hover:translate-y-[-2px] inline-block">Politique de confidentialité</a>
              <a href={siteConfig.legal.cgu} className="hover:text-white transition-colors hover:translate-y-[-2px] inline-block">CGU</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
