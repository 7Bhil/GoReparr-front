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
import AdminDashboard from '@/pages/AdminDashboard'

// Client User Space
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import DashboardHome from '@/components/dashboard/DashboardHome'
import DashboardOrders from '@/components/dashboard/DashboardOrders'
import DashboardOrder from '@/components/dashboard/DashboardOrder'
import DashboardProfile from '@/components/dashboard/DashboardProfile'
import DashboardBecomeArtisan from '@/components/dashboard/DashboardBecomeArtisan'

// Artisan Pro Space
import ArtisanLayout from '@/components/artisan/ArtisanLayout'
import ArtisanHome from '@/components/artisan/ArtisanHome'
import ArtisanRequests from '@/components/artisan/ArtisanRequests'
import ArtisanEarnings from '@/components/artisan/ArtisanEarnings'
import ArtisanProfile from '@/components/artisan/ArtisanProfile'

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
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/artisan/:id" element={<ArtisanProfilePage />} />
        <Route path="/tracking" element={<OrderTrackingPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        
        {/* Client Space */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="orders" element={<DashboardOrders />} />
          <Route path="order" element={<DashboardOrder />} />
          <Route path="profile" element={<DashboardProfile />} />
          <Route path="become-artisan" element={<DashboardBecomeArtisan />} />
        </Route>

        {/* Artisan Pro Space */}
        <Route path="/artisan-dashboard" element={<ArtisanLayout />}>
          <Route index element={<ArtisanHome />} />
          <Route path="requests" element={<ArtisanRequests />} />
          <Route path="earnings" element={<ArtisanEarnings />} />
          <Route path="profile" element={<ArtisanProfile />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
