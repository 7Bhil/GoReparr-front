import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import HowItWorks from '@/components/HowItWorks'
import Services from '@/components/Services'
import WhyUs from '@/components/WhyUs'
import Footer from '@/components/Footer'
import Signup from '@/components/Signup'
import Login from '@/components/Login'

import ServicesPage from '@/pages/ServicesPage'
import ArtisanProfilePage from '@/pages/ArtisanProfilePage'
import OrderTrackingPage from '@/pages/OrderTrackingPage'
import NotFound from '@/pages/NotFound'

// Client User Space
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import DashboardHome from '@/components/dashboard/DashboardHome'
import DashboardOrders from '@/components/dashboard/DashboardOrders'
import DashboardOrder from '@/components/dashboard/DashboardOrder'
import DashboardProfile from '@/components/dashboard/DashboardProfile'
import DashboardBecomeArtisan from '@/components/dashboard/DashboardBecomeArtisan'
import ArtisanDirectory from '@/components/dashboard/ArtisanDirectory'
import DashboardNotifications from '@/components/dashboard/DashboardNotifications'
import DashboardSupport from '@/components/dashboard/DashboardSupport'
import AdminComplaints from '@/components/admin/AdminComplaints'

// Artisan Pro Space
import ArtisanLayout from '@/components/artisan/ArtisanLayout'
import ArtisanHome from '@/components/artisan/ArtisanHome'
import ArtisanRequests from '@/components/artisan/ArtisanRequests'
import ArtisanEarnings from '@/components/artisan/ArtisanEarnings'
import ArtisanProfile from '@/components/artisan/ArtisanProfile'

// Admin Portal Space
import AdminLayout from '@/components/admin/AdminLayout'
import AdminHome from '@/components/admin/AdminHome'
import AdminOrders from '@/components/admin/AdminOrders'
import AdminArtisans from '@/components/admin/AdminArtisans'
import AdminUsers from '@/components/admin/AdminUsers'
import AdminServices from '@/components/admin/AdminServices'
import AdminPayments from '@/components/admin/AdminPayments'
import AdminSettings from '@/components/admin/AdminSettings'

// Moderation Space
import ModerationLayout from '@/components/moderation/ModerationLayout'
import ModerationHome from '@/components/moderation/ModerationHome'
import ModerationProfile from '@/components/moderation/ModerationProfile'

// Support / Service Client Space
import SupportLayout from '@/components/support/SupportLayout'
import SupportHome from '@/components/support/SupportHome'
import SupportProfile from '@/components/support/SupportProfile'

// Finance & DAF Space (SYSCOHADA & Benin Tax Compliant)
import FinanceLayout from '@/components/finance/FinanceLayout'
import FinanceHome from '@/components/finance/FinanceHome'
import FinanceSyscohada from '@/components/finance/FinanceSyscohada'
import FinanceFiscalite from '@/components/finance/FinanceFiscalite'
import FinanceTresorerie from '@/components/finance/FinanceTresorerie'
import FinanceProfile from '@/components/finance/FinanceProfile'

import { AuthProvider } from '@/context/AuthContext'
import InstallPWAPrompt from '@/components/InstallPWAPrompt'
import OfflineBanner from '@/components/ui/OfflineBanner'
import SplashScreen from '@/components/ui/SplashScreen'
import BirthDateModal from '@/components/ui/BirthDateModal'

function LandingPage() {
  return (
    <>
      <Header />
      <Hero />
      <Services />
      <HowItWorks />
      <WhyUs />
      <Footer />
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
        <InstallPWAPrompt />
        <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/artisan/:id" element={<ArtisanProfilePage />} />
        <Route path="/tracking" element={<OrderTrackingPage />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        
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
    </Router>
    </AuthProvider>
  )
}

export default App
