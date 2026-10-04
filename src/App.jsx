import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import HowItWorks from '@/components/HowItWorks'
import Services from '@/components/Services'
import WhyUs from '@/components/WhyUs'
import Footer from '@/components/Footer'
import Signup from '@/components/Signup'
import Login from '@/components/Login'

import { lazy, Suspense } from 'react'

// Public Pages
const ServicesPage = lazy(() => import('@/pages/ServicesPage'))
const ArtisanProfilePage = lazy(() => import('@/pages/ArtisanProfilePage'))
const OrderTrackingPage = lazy(() => import('@/pages/OrderTrackingPage'))
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'))
const ResetPassword = lazy(() => import('@/pages/ResetPassword'))
const NotFound = lazy(() => import('@/pages/NotFound'))

// Client User Space
const DashboardLayout = lazy(() => import('@/components/dashboard/DashboardLayout'))
const DashboardHome = lazy(() => import('@/components/dashboard/DashboardHome'))
const DashboardOrders = lazy(() => import('@/components/dashboard/DashboardOrders'))
const DashboardOrder = lazy(() => import('@/components/dashboard/DashboardOrder'))
const DashboardProfile = lazy(() => import('@/components/dashboard/DashboardProfile'))
const DashboardBecomeArtisan = lazy(() => import('@/components/dashboard/DashboardBecomeArtisan'))
const ArtisanDirectory = lazy(() => import('@/components/dashboard/ArtisanDirectory'))
const DashboardNotifications = lazy(() => import('@/components/dashboard/DashboardNotifications'))
const DashboardSupport = lazy(() => import('@/components/dashboard/DashboardSupport'))
const AdminComplaints = lazy(() => import('@/components/admin/AdminComplaints'))

// Artisan Pro Space
const ArtisanLayout = lazy(() => import('@/components/artisan/ArtisanLayout'))
const ArtisanHome = lazy(() => import('@/components/artisan/ArtisanHome'))
const ArtisanRequests = lazy(() => import('@/components/artisan/ArtisanRequests'))
const ArtisanEarnings = lazy(() => import('@/components/artisan/ArtisanEarnings'))
const ArtisanProfile = lazy(() => import('@/components/artisan/ArtisanProfile'))

// Admin Portal Space
const AdminLayout = lazy(() => import('@/components/admin/AdminLayout'))
const AdminHome = lazy(() => import('@/components/admin/AdminHome'))
const AdminOrders = lazy(() => import('@/components/admin/AdminOrders'))
const AdminArtisans = lazy(() => import('@/components/admin/AdminArtisans'))
const AdminUsers = lazy(() => import('@/components/admin/AdminUsers'))
const AdminServices = lazy(() => import('@/components/admin/AdminServices'))
const AdminPayments = lazy(() => import('@/components/admin/AdminPayments'))
const AdminSettings = lazy(() => import('@/components/admin/AdminSettings'))

// Moderation Space
const ModerationLayout = lazy(() => import('@/components/moderation/ModerationLayout'))
const ModerationHome = lazy(() => import('@/components/moderation/ModerationHome'))
const ModerationProfile = lazy(() => import('@/components/moderation/ModerationProfile'))

// Support / Service Client Space
const SupportLayout = lazy(() => import('@/components/support/SupportLayout'))
const SupportHome = lazy(() => import('@/components/support/SupportHome'))
const SupportProfile = lazy(() => import('@/components/support/SupportProfile'))

// Finance & DAF Space (SYSCOHADA & Benin Tax Compliant)
const FinanceLayout = lazy(() => import('@/components/finance/FinanceLayout'))
const FinanceHome = lazy(() => import('@/components/finance/FinanceHome'))
const FinanceSyscohada = lazy(() => import('@/components/finance/FinanceSyscohada'))
const FinanceFiscalite = lazy(() => import('@/components/finance/FinanceFiscalite'))
const FinanceTresorerie = lazy(() => import('@/components/finance/FinanceTresorerie'))
const FinanceProfile = lazy(() => import('@/components/finance/FinanceProfile'))

import { AuthProvider } from '@/context/AuthContext'
import OfflineBanner from '@/components/ui/OfflineBanner'
import SplashScreen from '@/components/ui/SplashScreen'
import BirthDateModal from '@/components/ui/BirthDateModal'
import ScrollToTop from '@/components/ScrollToTop'

function LandingPage() {
  return (
    <>
      <Header />
      <Hero />
      <Services />
      <HowItWorks />
      <WhyUs />
      <Footer />
      <ScrollToTop />
    </>
  )
}

function App() {
  return (
    <AuthProvider>
      <SplashScreen />
      <OfflineBanner />
      <BirthDateModal />
      <Router>
        <Suspense fallback={
          <div className="min-h-screen bg-[#0E3864] flex flex-col items-center justify-center p-6 text-white font-sans">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4" />
            <div className="text-xs font-bold text-slate-300">Chargement de GoRéparr...</div>
          </div>
        }>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/artisan/:id" element={<ArtisanProfilePage />} />
            <Route path="/tracking" element={<OrderTrackingPage />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Client Space */}
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="orders" element={<DashboardOrders />} />
              <Route path="directory" element={<ArtisanDirectory />} />
              <Route path="order" element={<DashboardOrder />} />
              <Route path="profile" element={<DashboardProfile />} />
              <Route path="become-artisan" element={<DashboardBecomeArtisan />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="support" element={<DashboardSupport />} />
            </Route>

            {/* Artisan Pro Space */}
            <Route path="/artisans" element={<ArtisanLayout />}>
              <Route index element={<ArtisanHome />} />
              <Route path="requests" element={<ArtisanRequests />} />
              <Route path="earnings" element={<ArtisanEarnings />} />
              <Route path="profile" element={<ArtisanProfile />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="support" element={<DashboardSupport />} />
            </Route>

            <Route path="/artisan-dashboard" element={<ArtisanLayout />}>
              <Route index element={<ArtisanHome />} />
              <Route path="requests" element={<ArtisanRequests />} />
              <Route path="earnings" element={<ArtisanEarnings />} />
              <Route path="profile" element={<ArtisanProfile />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="support" element={<DashboardSupport />} />
            </Route>

            {/* Admin Portal Space */}
            <Route path="/go" element={<AdminLayout />}>
              <Route index element={<AdminHome />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="artisans" element={<AdminArtisans />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="services" element={<AdminServices />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="complaints" element={<AdminComplaints />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            {/* Moderation Portal Space */}
            <Route path="/moderation" element={<ModerationLayout />}>
              <Route index element={<ModerationHome />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="artisans" element={<AdminArtisans />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="profile" element={<ModerationProfile />} />
            </Route>

            {/* Service Client & SAV Portal Space */}
            <Route path="/service-client" element={<SupportLayout />}>
              <Route index element={<SupportHome />} />
              <Route path="artisans" element={<AdminArtisans />} />
              <Route path="complaints" element={<AdminComplaints />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="profile" element={<SupportProfile />} />
            </Route>

            {/* Finance & DAF Portal Space */}
            <Route path="/finance" element={<FinanceLayout />}>
              <Route index element={<FinanceHome />} />
              <Route path="syscohada" element={<FinanceSyscohada />} />
              <Route path="fiscalite" element={<FinanceFiscalite />} />
              <Route path="tresorerie" element={<FinanceTresorerie />} />
              <Route path="payouts" element={<AdminPayments />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="profile" element={<FinanceProfile />} />
            </Route>

            {/* Catch-all 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  )
}

export default App
