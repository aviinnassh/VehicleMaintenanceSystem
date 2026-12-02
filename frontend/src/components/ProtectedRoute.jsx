import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// ProtectedRoute ensures that only logged in users (and authorized roles) can view certain pages
const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading session...</p>
      </div>
    );
  }

  // Not logged in -> send to login page
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check role permissions if specified
  const hasAccess =
    allowedRoles.length === 0 ||
    allowedRoles.includes(user?.role) ||
    (allowedRoles.includes('ADMIN') && (user?.is_staff || user?.is_superuser));

  if (!hasAccess) {
    // Redirect based on the user's actual role
    if (user?.role === 'ADMIN' || user?.is_staff || user?.is_superuser) return <Navigate to="/admin" replace />;
    if (user?.role === 'SERVICE_CENTER') return <Navigate to="/service-center" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
