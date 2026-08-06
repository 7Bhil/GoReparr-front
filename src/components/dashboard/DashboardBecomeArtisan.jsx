import { Briefcase } from 'lucide-react'

export default function DashboardBecomeArtisan() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-16 h-16 bg-gradient-to-br from-[#F97316]/10 to-orange-100 rounded-2xl flex items-center justify-center mb-4">
        <Briefcase className="w-8 h-8 text-[#F97316]" />
      </div>
      <h1 className="text-2xl font-bold text-[#1E3A5F] mb-2">Devenir artisan</h1>
      <p className="text-gray-500">Page en construction</p>
    </div>
  )
}
