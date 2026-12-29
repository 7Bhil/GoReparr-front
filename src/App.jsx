import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import HowItWorks from '@/components/HowItWorks'
import Services from '@/components/Services'
import WhyUs from '@/components/WhyUs'
import FAQSection from '@/components/FAQSection'
import Footer from '@/components/Footer'
import SEOHead from '@/components/ui/SEOHead'
import AuthPortal from '@/components/AuthPortal'
import InstallPWAPrompt from '@/components/InstallPWAPrompt'

import { lazy, Suspense } from 'react'
import FEATURE_FLAGS from '@/config/features'

// Public Pages
const ServicesPage = lazy(() => import('@/pages/ServicesPage'))
const B2BPage = lazy(() => import('@/components/B2BPage'))
const BlogListPage = lazy(() => import('@/components/BlogListPage'))
const BlogDetailPage = lazy(() => import('@/components/BlogDetailPage'))
const BlogEditorDashboard = lazy(() => import('@/components/blog/BlogEditorDashboard'))
const ArtisanProfilePage = lazy(() => import('@/pages/ArtisanProfilePage'))
const PublicArtisanDirectoryPage = lazy(() => import('@/pages/PublicArtisanDirectoryPage'))
const OrderTrackingPage = lazy(() => import('@/pages/OrderTrackingPage'))
const WhatsAppOrderContinuePage = lazy(() => import('@/pages/WhatsAppOrderContinuePage'))
const WholesalerPortalPage = lazy(() => import('@/pages/WholesalerPortalPage'))
const DiasporaPortalPage = lazy(() => import('@/pages/DiasporaPortalPage'))
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'))
const ResetPassword = lazy(() => import('@/pages/ResetPassword'))
const NotFound = lazy(() => import('@/pages/NotFound'))
const DevDashboard = lazy(() => import('@/pages/DevDashboard'))

// Client User Space
const DashboardLayout = lazy(() => import('@/components/dashboard/DashboardLayout'))
const DashboardHome = lazy(() => import('@/components/dashboard/DashboardHome'))
const DashboardOrders = lazy(() => import('@/components/dashboard/DashboardOrders'))
const DashboardOrder = lazy(() => import('@/components/dashboard/DashboardOrder'))
const DashboardInvoices = lazy(() => import('@/components/dashboard/DashboardInvoices'))
const DashboardProfile = lazy(() => import('@/components/dashboard/DashboardProfile'))
const DashboardBecomeArtisan = lazy(() => import('@/components/dashboard/DashboardBecomeArtisan'))
const ArtisanDirectory = lazy(() => import('@/components/dashboard/ArtisanDirectory'))
const DashboardNotifications = lazy(() => import('@/components/dashboard/DashboardNotifications'))
const DashboardSupport = lazy(() => import('@/components/dashboard/DashboardSupport'))
const DashboardReferral = lazy(() => import('@/components/dashboard/DashboardReferral'))
const ClientBnplPanel = lazy(() => import('@/components/dashboard/ClientBnplPanel'))
const AdminComplaints = lazy(() => import('@/components/admin/AdminComplaints'))
const AdminB2BContracts = lazy(() => import('@/components/admin/AdminB2BContracts'))
const AdminBnplMonitor = lazy(() => import('@/components/admin/AdminBnplMonitor'))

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
const AdminWholesalers = lazy(() => import('@/components/admin/AdminWholesalers'))
const AdminPayments = lazy(() => import('@/components/admin/AdminPayments'))
const AdminTransactions = lazy(() => import('@/components/admin/AdminTransactions'))
const AdminSettings = lazy(() => import('@/components/admin/AdminSettings'))
const AdminProfile = lazy(() => import('@/components/admin/AdminProfile'))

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
import RouteGuard from '@/components/auth/RouteGuard'
import { CAPABILITIES } from '@/auth/permissions'
import OfflineBanner from '@/components/ui/OfflineBanner'
import SplashScreen from '@/components/ui/SplashScreen'
import BirthDateModal from '@/components/ui/BirthDateModal'
import ScrollToTop from '@/components/ScrollToTop'
import AppLoader from '@/components/ui/AppLoader'
import { useEffect } from 'react'
import { api } from '@/services/api'

function VisitTracker() {
  useEffect(() => {
    // Enregistre discrètement la consultation de la plateforme
    api.post('/visits').catch(() => {})
  }, [])
  return null
}

function LandingPage() {
  return (
    <>
      <SEOHead
        title="GoRéparr Bénin | Dépannage et Artisans Qualifiés à Domicile"
        description="Trouvez en moins de 15 min un artisan certifié au Bénin : plombier à Cotonou, électricien à Calavi, climatisation, mécanique et dépannage à domicile."
        canonical="https://goreparr.com/"
      />
      <Header />
      <Hero />
      <Services />
      <HowItWorks />
      <WhyUs />
      <FAQSection />
      <Footer />
      <ScrollToTop />
    </>
  )
}

function App() {
  return (
    <AuthProvider>
      <VisitTracker />
      <SplashScreen />
      <OfflineBanner />
      <BirthDateModal />
      <Router>
        <Suspense fallback={
          <AppLoader />
        }>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/entreprises" element={<B2BPage />} />
            <Route path="/b2b" element={<Navigate to="/entreprises" replace />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route
              path="/redaction"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_EDITORIAL} loadingMessage="Vérification de l'espace rédaction...">
                  <BlogEditorDashboard />
                </RouteGuard>
              }
            />
            <Route path="/annuaire" element={<PublicArtisanDirectoryPage />} />
            <Route path="/artisans-annuaire" element={<Navigate to="/annuaire" replace />} />
            <Route path="/artisan/:id" element={<ArtisanProfilePage />} />
            <Route path="/diaspora" element={<DiasporaPortalPage />} />
            <Route path="/order/continue" element={<WhatsAppOrderContinuePage />} />
            <Route path="/order/continue/:token" element={<WhatsAppOrderContinuePage />} />
            <Route path="/orders/:id" element={<WhatsAppOrderContinuePage />} />
            <Route
              path="/grossiste"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_WHOLESALER} loadingMessage="Vérification de l'espace grossiste...">
                  <WholesalerPortalPage />
                </RouteGuard>
              }
            />
            <Route
              path="/tracking"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_CLIENT} loadingMessage="Vérification de votre session de suivi...">
                  <OrderTrackingPage />
                </RouteGuard>
              }
            />
            <Route
              path="/tracking/:orderId"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_CLIENT} loadingMessage="Vérification de votre session de suivi...">
                  <OrderTrackingPage />
                </RouteGuard>
              }
            />
            <Route element={<AuthPortal />}>
              <Route path="/signup" element={null} />
              <Route path="/login" element={null} />
            </Route>
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Client Space */}
            <Route
              path="/dashboard"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_CLIENT} loadingMessage="Chargement de votre espace GoRéparr...">
                  <DashboardLayout />
                </RouteGuard>
              }
            >
              <Route index element={<DashboardHome />} />
              <Route path="orders" element={<DashboardOrders />} />
              <Route path="invoices" element={<DashboardInvoices />} />
              <Route path="bnpl" element={<ClientBnplPanel />} />
              <Route path="directory" element={<ArtisanDirectory />} />
              <Route path="order" element={<DashboardOrder />} />
              <Route path="profile" element={<DashboardProfile />} />
              <Route path="become-artisan" element={<DashboardBecomeArtisan />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="support" element={<DashboardSupport />} />
              <Route path="parrainage" element={FEATURE_FLAGS.V2_REFERRAL ? <DashboardReferral /> : <Navigate to="/dashboard" replace />} />
              <Route path="referral" element={<Navigate to={FEATURE_FLAGS.V2_REFERRAL ? '/dashboard/parrainage' : '/dashboard'} replace />} />
            </Route>

            {/* Artisan Pro Space */}
            <Route
              path="/artisans"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_CLIENT} loadingMessage="Vérification de l'espace artisan...">
                  <ArtisanLayout />
                </RouteGuard>
              }
            >
              <Route index element={<ArtisanHome />} />
              <Route path="requests" element={<ArtisanRequests />} />
              <Route path="earnings" element={<ArtisanEarnings />} />
              <Route path="profile" element={<ArtisanProfile />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="support" element={<DashboardSupport />} />
              <Route path="parrainage" element={FEATURE_FLAGS.V2_REFERRAL ? <DashboardReferral /> : <Navigate to="/dashboard" replace />} />
              <Route path="referral" element={<Navigate to={FEATURE_FLAGS.V2_REFERRAL ? '/dashboard/parrainage' : '/dashboard'} replace />} />
            </Route>

            <Route
              path="/artisan-dashboard"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_CLIENT} loadingMessage="Vérification de l'espace artisan...">
                  <ArtisanLayout />
                </RouteGuard>
              }
            >
              <Route index element={<ArtisanHome />} />
              <Route path="requests" element={<ArtisanRequests />} />
              <Route path="earnings" element={<ArtisanEarnings />} />
              <Route path="profile" element={<ArtisanProfile />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="support" element={<DashboardSupport />} />
              <Route path="parrainage" element={FEATURE_FLAGS.V2_REFERRAL ? <DashboardReferral /> : <Navigate to="/dashboard" replace />} />
              <Route path="referral" element={<Navigate to={FEATURE_FLAGS.V2_REFERRAL ? '/dashboard/parrainage' : '/dashboard'} replace />} />
            </Route>

            {/* Admin Portal Space */}
            <Route
              path="/go"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_ADMIN} loadingMessage="Vérification de la session administrateur...">
                  <AdminLayout />
                </RouteGuard>
              }
            >
              <Route index element={<AdminHome />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="commande" element={<Navigate to="/go/orders" replace />} />
              <Route path="commandes" element={<Navigate to="/go/orders" replace />} />
              <Route path="artisans" element={<AdminArtisans />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="services" element={<AdminServices />} />
              <Route path="wholesalers" element={<AdminWholesalers />} />
              <Route path="b2b-contracts" element={FEATURE_FLAGS.V2_B2B_CONTRACTS ? <AdminB2BContracts /> : <Navigate to="/go" replace />} />
              <Route path="transactions" element={<AdminTransactions />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="bnpl" element={<AdminBnplMonitor />} />
              <Route path="complaints" element={<AdminComplaints />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="profile" element={<AdminProfile />} />
            </Route>

            {/* Moderation Portal Space */}
            <Route
              path="/moderation"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_MODERATION} loadingMessage="Vérification de la session modérateur...">
                  <ModerationLayout />
                </RouteGuard>
              }
            >
              <Route index element={<ModerationHome />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="artisans" element={<AdminArtisans />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="profile" element={<ModerationProfile />} />
            </Route>

            {/* Service Client & SAV Portal Space */}
            <Route
              path="/service-client"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_SUPPORT} loadingMessage="Vérification de la session Service Client...">
                  <SupportLayout />
                </RouteGuard>
              }
            >
              <Route index element={<SupportHome />} />
              <Route path="artisans" element={<AdminArtisans />} />
              <Route path="complaints" element={<AdminComplaints />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="profile" element={<SupportProfile />} />
            </Route>

            {/* Direction Financière & DAF Portal Space (nouvelle route canonique + redirections /finance) */}
            <Route
              path="/direction-financiere"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_FINANCE} loadingMessage="Vérification de la session Direction Financière...">
                  <FinanceLayout />
                </RouteGuard>
              }
            >
              <Route index element={<FinanceHome />} />
              <Route path="syscohada" element={<FinanceSyscohada />} />
              <Route path="fiscalite" element={<FinanceFiscalite />} />
              <Route path="tresorerie" element={<FinanceTresorerie />} />
              <Route path="transactions" element={<AdminTransactions />} />
              <Route path="payouts" element={<AdminPayments />} />
              <Route path="notifications" element={<DashboardNotifications />} />
              <Route path="profile" element={<FinanceProfile />} />
            </Route>
            <Route path="/finance" element={<Navigate to="/direction-financiere" replace />} />
            <Route path="/finance/syscohada" element={<Navigate to="/direction-financiere/syscohada" replace />} />
            <Route path="/finance/fiscalite" element={<Navigate to="/direction-financiere/fiscalite" replace />} />
            <Route path="/finance/tresorerie" element={<Navigate to="/direction-financiere/tresorerie" replace />} />
            <Route path="/finance/transactions" element={<Navigate to="/direction-financiere/transactions" replace />} />
            <Route path="/finance/payouts" element={<Navigate to="/direction-financiere/payouts" replace />} />
            <Route path="/finance/notifications" element={<Navigate to="/direction-financiere/notifications" replace />} />
            <Route path="/finance/profile" element={<Navigate to="/direction-financiere/profile" replace />} />

            {/* Direct aliases for /commande, /commandes and /factures */}
            <Route path="/commande" element={<Navigate to="/dashboard/order" replace />} />
            <Route path="/commandes" element={<Navigate to="/dashboard/orders" replace />} />
            <Route path="/factures" element={<Navigate to="/dashboard/invoices" replace />} />

            {/* Developer Console Space (UI guard uniquement — autorisation serveur requise sur /dev/*) */}
            <Route
              path="/dev"
              element={
                <RouteGuard capability={CAPABILITIES.PORTAL_DEV} loadingMessage="Vérification des droits techniques...">
                  <DevDashboard />
                </RouteGuard>
              }
            />

            {/* Catch-all 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <InstallPWAPrompt />
        </Suspense>
      </Router>
    </AuthProvider>
  )
}

export default App
