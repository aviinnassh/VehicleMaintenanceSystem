import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogIn, Key, Mail, AlertCircle } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const { login, isAuthenticated, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  if (!authLoading && isAuthenticated) {
    if (user?.role === 'ADMIN' || user?.is_staff || user?.is_superuser) return <Navigate to="/admin" replace />;
    if (user?.role === 'SERVICE_CENTER') return <Navigate to="/service-center" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: '' }));
    }
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const newFieldErrors = {};

    if (!email.trim()) {
      newFieldErrors.email = 'Please enter your email or username.';
    }
    if (!password) {
      newFieldErrors.password = 'Please enter your password.';
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      setError('Please provide all required credentials.');
      return;
    }

    setLoading(true);

    try {
      const user = await login(email.trim(), password);
      // Route user to appropriate portal based on their role
      if (user.role === 'ADMIN') {
        navigate('/admin');
      } else if (user.role === 'SERVICE_CENTER') {
        navigate('/service-center');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      const data = err.response?.data;
      let msg = 'Invalid email/username or password. Please try again.';
      const mapped = {};

      if (data) {
        if (typeof data.detail === 'string') {
          msg = data.detail;
        } else if (typeof data === 'string') {
          msg = data;
        } else if (typeof data === 'object') {
          for (const [k, v] of Object.entries(data)) {
            const errStr = Array.isArray(v) ? v[0] : (typeof v === 'string' ? v : '');
            if (k === 'detail' || k === 'non_field_errors') {
              msg = errStr;
            } else {
              mapped[k] = errStr;
            }
          }
        }
      }

      setFieldErrors(mapped);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            display: 'inline-flex',
            padding: '0.85rem',
            background: 'rgba(99, 102, 241, 0.15)',
            color: 'var(--primary)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1rem',
          }}>
            <LogIn size={28} />
          </div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Welcome Back</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Sign in to access your vehicle maintenance dashboard
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="email">Email or Username</label>
            <div style={{ position: 'relative' }}>
              <input
                id="email"
                type="text"
                className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                placeholder="name@example.com or username"
                value={email}
                onChange={handleEmailChange}
                required
                style={{ paddingLeft: '2.5rem' }}
              />
              <Mail size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            </div>
            {fieldErrors.email && (
              <div className="invalid-feedback">
                <AlertCircle size={13} /> {fieldErrors.email}
              </div>
            )}
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type="password"
                className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                value={password}
                onChange={handlePasswordChange}
                required
                style={{ paddingLeft: '2.5rem' }}
              />
              <Key size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            </div>
            {fieldErrors.password && (
              <div className="invalid-feedback">
                <AlertCircle size={13} /> {fieldErrors.password}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.85rem' }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: '1.75rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Don't have an account yet?{' '}
          <Link to="/register" style={{ fontWeight: 600 }}>
            Create one here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
