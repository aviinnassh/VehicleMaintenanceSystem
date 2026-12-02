import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/auth/Login';
import RegisterCustomer from './pages/auth/RegisterCustomer';
import RegisterServiceCenter from './pages/auth/RegisterServiceCenter';
import VerifyOTP from './pages/auth/VerifyOTP';

// Shared Pages
import NotificationsPage from './pages/NotificationsPage';

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import VehiclesPage from './pages/customer/VehiclesPage';
import BookServicePage from './pages/customer/BookServicePage';
import InvoicesPage from './pages/customer/InvoicesPage';

// Service Center Pages
import ServiceCenterDashboard from './pages/service_center/ServiceCenterDashboard';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              
              {/* Registration Routes */}
              <Route path="/register" element={<RegisterCustomer />} />
              <Route path="/register/customer" element={<RegisterCustomer />} />
              <Route path="/register/service-center" element={<RegisterServiceCenter />} />

              {/* OTP Verification */}
              <Route path="/verify-otp" element={<VerifyOTP />} />

              {/* Customer Routes */}
              <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
                <Route path="/dashboard" element={<CustomerDashboard />} />
                <Route path="/vehicles" element={<VehiclesPage />} />
                <Route path="/book" element={<BookServicePage />} />
              </Route>

              {/* Shared Access (Notifications, Invoices for Customers, Service Centers & Admin) */}
              <Route element={<ProtectedRoute allowedRoles={['CUSTOMER', 'SERVICE_CENTER', 'ADMIN']} />}>
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/invoices" element={<InvoicesPage />} />
              </Route>

              {/* Service Center Routes */}
              <Route element={<ProtectedRoute allowedRoles={['SERVICE_CENTER']} />}>
                <Route path="/service-center" element={<ServiceCenterDashboard />} />
                <Route path="/service-center/bookings" element={<ServiceCenterDashboard />} />
              </Route>

              {/* Admin Routes */}
              <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="/admin" element={<AdminDashboard />} />
              </Route>

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
