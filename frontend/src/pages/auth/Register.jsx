import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, Car, Wrench, AlertCircle, CheckCircle2 } from 'lucide-react';

const Register = () => {
  const [role, setRole] = useState('CUSTOMER'); // 'CUSTOMER' or 'SERVICE_CENTER'
  const [formData, setFormData] = useState({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    password: '',
    confirm_password: '',
    center_name: '',
    address: '',
    city: '',
  });

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const isMinLength = formData.password.length >= 6;
  const isNotNumeric = formData.password.length > 0 && !/^\d+$/.test(formData.password);
  const isMatching = formData.password.length > 0 && formData.password === formData.confirm_password;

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
      const payload = { ...formData, role };
      const res = await register(payload);

      // Navigate to OTP verification screen
      navigate('/verify-otp', {
        state: {
          email: formData.email,
        },
      });
    } catch (err) {
      console.error(err);
      if (err.response?.data) {
        const errorData = err.response.data;
        const mappedErrors = {};
        let bannerMsg = '';

        if (typeof errorData === 'object' && !Array.isArray(errorData)) {
          for (const [key, val] of Object.entries(errorData)) {
            const msg = Array.isArray(val) ? val[0] : (typeof val === 'string' ? val : '');
            if (key === 'detail' || key === 'non_field_errors') {
              bannerMsg = msg;
            } else {
              mappedErrors[key] = msg;
            }
          }
        } else if (typeof errorData === 'string') {
          bannerMsg = errorData;
        }

        setFieldErrors(mappedErrors);
        setError(bannerMsg || (Object.keys(mappedErrors).length > 0 ? 'Please review and fix the highlighted fields below.' : 'Registration failed.'));
      } else {
        setError('Registration failed. Please check your network and inputs.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '540px', padding: '2.5rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{
            display: 'inline-flex',
            padding: '0.85rem',
            background: 'rgba(6, 182, 212, 0.15)',
            color: 'var(--accent-cyan)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1rem',
          }}>
            <UserPlus size={28} />
          </div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Create Your Account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Join AutoCare for automated service recommendations and booking
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.75rem',
          background: 'var(--bg-input)',
          padding: '0.35rem',
          borderRadius: 'var(--radius-sm)',
          marginBottom: '1.5rem',
        }}>
          <button
            type="button"
            onClick={() => {
              setRole('CUSTOMER');
              setFieldErrors({});
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.6rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              transition: 'all 0.2s',
              background: role === 'CUSTOMER' ? 'var(--primary)' : 'transparent',
              color: role === 'CUSTOMER' ? '#fff' : 'var(--text-muted)',
            }}
          >
            <Car size={16} /> Vehicle Owner
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('SERVICE_CENTER');
              setFieldErrors({});
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.6rem',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem',
              transition: 'all 0.2s',
              background: role === 'SERVICE_CENTER' ? 'var(--primary)' : 'transparent',
              color: role === 'SERVICE_CENTER' ? '#fff' : 'var(--text-muted)',
            }}
          >
            <Wrench size={16} /> Service Center
          </button>
        </div>

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {role === 'CUSTOMER' ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>First Name</label>
                <input
                  type="text"
                  name="first_name"
                  className={`form-control ${fieldErrors.first_name ? 'is-invalid' : ''}`}
                  placeholder="John"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.first_name && (
                  <div className="invalid-feedback">
                    <AlertCircle size={13} /> {fieldErrors.first_name}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Last Name</label>
                <input
                  type="text"
                  name="last_name"
                  className={`form-control ${fieldErrors.last_name ? 'is-invalid' : ''}`}
                  placeholder="Doe"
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
          ) : (
            <>
              <div className="form-group">
                <label>Service Center Name</label>
                <input
                  type="text"
                  name="center_name"
                  className={`form-control ${fieldErrors.center_name ? 'is-invalid' : ''}`}
                  placeholder="e.g. Apex Auto Care & Tires"
                  value={formData.center_name}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.center_name && (
                  <div className="invalid-feedback">
                    <AlertCircle size={13} /> {fieldErrors.center_name}
                  </div>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    name="city"
                    className={`form-control ${fieldErrors.city ? 'is-invalid' : ''}`}
                    placeholder="e.g. Mumbai"
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                  {fieldErrors.city && (
                    <div className="invalid-feedback">
                      <AlertCircle size={13} /> {fieldErrors.city}
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label>Street Address</label>
                  <input
                    type="text"
                    name="address"
                    className={`form-control ${fieldErrors.address ? 'is-invalid' : ''}`}
                    placeholder="e.g. 104 Highway Link"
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
            </>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
              {fieldErrors.email && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.email}
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                className={`form-control ${fieldErrors.phone ? 'is-invalid' : ''}`}
                placeholder="+91 9876543210"
                value={formData.phone}
                onChange={handleChange}
                required
              />
              {fieldErrors.phone && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.phone}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>Password (min 6 chars)</label>
              <input
                type="password"
                name="password"
                className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                minLength={6}
                required
              />
              {fieldErrors.password && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.password}
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type="password"
                name="confirm_password"
                className={`form-control ${fieldErrors.confirm_password ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                value={formData.confirm_password}
                onChange={handleChange}
                minLength={6}
                required
              />
              {fieldErrors.confirm_password && (
                <div className="invalid-feedback">
                  <AlertCircle size={13} /> {fieldErrors.confirm_password}
                </div>
              )}
            </div>
          </div>

          {/* Password Live Validation UI section */}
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

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.85rem', marginTop: '0.5rem' }}
            disabled={loading}
          >
            {loading ? 'Creating account...' : `Register as ${role === 'CUSTOMER' ? 'Vehicle Owner' : 'Service Center'}`}
          </button>
        </form>

        <div style={{ marginTop: '1.75rem', textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
