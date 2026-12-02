import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Wrench, AlertCircle, Mail, Phone, Lock, Building, MapPin, User, Car, CheckCircle2 } from 'lucide-react';

const RegisterServiceCenter = () => {
  // Component state for Service Center registration
  const [formData, setFormData] = useState({
    center_name: '',
    first_name: '',
    last_name: '',
    city: '',
    address: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const { register, isAuthenticated, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  if (!authLoading && isAuthenticated) {
    if (user?.role === 'ADMIN' || user?.is_staff || user?.is_superuser) return <Navigate to="/admin" replace />;
    if (user?.role === 'SERVICE_CENTER') return <Navigate to="/service-center" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  // Handle typing inside any input
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const isMinLength = formData.password.length >= 6;
  const isNotNumeric = formData.password.length > 0 && !/^\d+$/.test(formData.password);
  const isMatching = formData.password.length > 0 && formData.password === formData.confirm_password;

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    if (formData.password !== formData.confirm_password) {
      setError('Passwords do not match. Please verify.');
      setFieldErrors((prev) => ({ ...prev, confirm_password: 'Passwords do not match.' }));
      return;
    }

    setLoading(true);

    try {
      const payload = {
        ...formData,
        role: 'SERVICE_CENTER',
      };

      const res = await register(payload);

      // On success, redirect to verify-otp page
      navigate('/verify-otp', {
        state: {
          email: formData.email,
        },
      });
    } catch (err) {
      console.error('Service center registration error:', err);
      if (err.response?.data) {
        const errData = err.response.data;
        const mappedErrors = {};
        let bannerMsg = '';

        if (typeof errData === 'object' && !Array.isArray(errData)) {
          for (const [key, val] of Object.entries(errData)) {
            const msg = Array.isArray(val) ? val[0] : (typeof val === 'string' ? val : '');
            if (key === 'detail' || key === 'non_field_errors') {
              bannerMsg = msg;
            } else {
              mappedErrors[key] = msg;
            }
          }
        } else if (typeof errData === 'string') {
          bannerMsg = errData;
        }

        setFieldErrors(mappedErrors);
        setError(bannerMsg || (Object.keys(mappedErrors).length > 0 ? 'Please review the highlighted errors below.' : 'Registration failed.'));
      } else {
        setError('Workshop registration failed. Please check your network and fields.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '580px', padding: '2.5rem 2rem' }}>
        
        {/* Title Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h1 style={{ fontSize: '1.75rem', margin: 0 }}>Service Center Partner Registration</h1>
        </div>

        {/* Error notification */}
        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Workshop / Garage Name */}
          <div className="form-group">
            <label htmlFor="center_name">Workshop / Service Center Name</label>
            <div style={{ position: 'relative' }}>
              <input
                id="center_name"
                type="text"
                name="center_name"
                className={`form-control ${fieldErrors.center_name ? 'is-invalid' : ''}`}
                placeholder="e.g. Apex Auto Care & Tires"
                value={formData.center_name}
                onChange={handleChange}
                required
                style={{ paddingLeft: '2.3rem' }}
              />
              <Building size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
            </div>
            {fieldErrors.center_name && (
              <div className="invalid-feedback">
                <AlertCircle size={13} /> {fieldErrors.center_name}
              </div>
            )}
          </div>

          {/* City and Address */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="city">City</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="city"
                  type="text"
                  name="city"
                  className={`form-control ${fieldErrors.city ? 'is-invalid' : ''}`}
                  placeholder="e.g. Mumbai"
                  value={formData.city}
                  onChange={handleChange}
                  required
                  style={{ paddingLeft: '2.3rem' }}
                />
                <MapPin size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              </div>
              {fieldErrors.city && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.city}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="address">Workshop Street Address</label>
              <input
                id="address"
                type="text"
                name="address"
                className={`form-control ${fieldErrors.address ? 'is-invalid' : ''}`}
                placeholder="e.g. 104 Highway Link Road"
                value={formData.address}
                onChange={handleChange}
                required
              />
              {fieldErrors.address && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.address}
                </div>
              )}
            </div>
          </div>

          {/* Workshop Manager / Contact Person Name */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="first_name">Owner / Manager First Name</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="first_name"
                  type="text"
                  name="first_name"
                  className={`form-control ${fieldErrors.first_name ? 'is-invalid' : ''}`}
                  placeholder="e.g. Rajesh"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  style={{ paddingLeft: '2.3rem' }}
                />
                <User size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              </div>
              {fieldErrors.first_name && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.first_name}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="last_name">Last Name</label>
              <input
                id="last_name"
                type="text"
                name="last_name"
                className={`form-control ${fieldErrors.last_name ? 'is-invalid' : ''}`}
                placeholder="e.g. Sharma"
                value={formData.last_name}
                onChange={handleChange}
              />
              {fieldErrors.last_name && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.last_name}
                </div>
              )}
            </div>
          </div>

          {/* Email and Phone */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="email">Business Email Address</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="email"
                  type="email"
                  name="email"
                  className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                  placeholder="service@apexautocare.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  style={{ paddingLeft: '2.3rem' }}
                />
                <Mail size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              </div>
              {fieldErrors.email && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.email}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="phone">Workshop Phone</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  className={`form-control ${fieldErrors.phone ? 'is-invalid' : ''}`}
                  placeholder="+91 9876543210"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  style={{ paddingLeft: '2.3rem' }}
                />
                <Phone size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              </div>
              {fieldErrors.phone && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.phone}
                </div>
              )}
            </div>
          </div>

          {/* Passwords */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  type="password"
                  name="password"
                  className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                  placeholder="Min 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  minLength={6}
                  required
                  style={{ paddingLeft: '2.3rem' }}
                />
                <Lock size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              </div>
              {fieldErrors.password && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.password}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirm_password">Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="confirm_password"
                  type="password"
                  name="confirm_password"
                  className={`form-control ${fieldErrors.confirm_password ? 'is-invalid' : ''}`}
                  placeholder="Repeat password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  minLength={6}
                  required
                  style={{ paddingLeft: '2.3rem' }}
                />
                <Lock size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              </div>
              {fieldErrors.confirm_password && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.confirm_password}
                </div>
              )}
            </div>
          </div>

          {/* Live password requirements checklist */}
          {formData.password && (
            <div className="password-checklist" style={{ marginBottom: '1.25rem' }}>
              <div className={`password-checklist-item ${isMinLength ? 'met' : ''}`}>
                <CheckCircle2 size={13} /> Min 6 characters
              </div>
              <div className={`password-checklist-item ${isNotNumeric ? 'met' : ''}`}>
                <CheckCircle2 size={13} /> Includes letters
              </div>
              <div className={`password-checklist-item ${isMatching ? 'met' : ''}`}>
                <CheckCircle2 size={13} /> Passwords match
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="btn"
            style={{
              width: '100%',
              padding: '0.85rem',
              marginTop: '0.5rem',
              background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
              color: '#ffffff',
            }}
            disabled={loading}
          >
            {loading ? 'Registering Workshop...' : 'Register as Service Center'}
          </button>
        </form>

        {/* Sign In link */}
        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>
            Sign In to Workshop
          </Link>
        </div>

        {/* Link back to Vehicle Owner Register */}
        <div style={{
          marginTop: '1.25rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          textAlign: 'center',
          fontSize: '0.9rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
        }}>
          <Car size={16} style={{ color: 'var(--primary)' }} />
          <span style={{ color: 'var(--text-muted)' }}>Are you a vehicle owner?</span>
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Register as Vehicle Owner
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterServiceCenter;
