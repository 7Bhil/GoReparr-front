import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import HowItWorks from '@/components/HowItWorks'
import Services from '@/components/Services'
import WhyUs from '@/components/WhyUs'
import Footer from '@/components/Footer'
import Signup from '@/components/Signup'
import Login from '@/components/Login'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import DashboardHome from '@/components/dashboard/DashboardHome'
import DashboardOrders from '@/components/dashboard/DashboardOrders'
import DashboardOrder from '@/components/dashboard/DashboardOrder'
import DashboardProfile from '@/components/dashboard/DashboardProfile'
import DashboardBecomeArtisan from '@/components/dashboard/DashboardBecomeArtisan'

function LandingPage() {
  return (
    <>
      <Header />
      <Hero />
      <HowItWorks />
      <Services />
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
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="orders" element={<DashboardOrders />} />
          <Route path="order" element={<DashboardOrder />} />
          <Route path="profile" element={<DashboardProfile />} />
          <Route path="become-artisan" element={<DashboardBecomeArtisan />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
