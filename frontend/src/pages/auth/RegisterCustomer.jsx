import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Car, AlertCircle, Mail, Phone, Lock, User, Wrench, CheckCircle2, Eye, EyeOff } from 'lucide-react';

const C = {
  bg: '#070D12',
  surface: '#0A121A',
  card: '#0D1B26',
  neon: '#00F5A0',
  neonDim: 'rgba(0, 245, 160, 0.12)',
  neonBorder: 'rgba(0, 245, 160, 0.28)',
  neonGlow: 'rgba(0, 245, 160, 0.35)',
  muted: '#8E9EAA',
  text: '#E8F4F0',
  textDim: '#6B8A98',
  red: '#EF4444',
  border: 'rgba(0, 245, 160, 0.18)',
  inputBg: 'rgba(0, 245, 160, 0.04)',
};

const RegisterCustomer = () => {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
        role: 'CUSTOMER',
      };

      await register(payload);

      navigate('/verify-otp', {
        state: {
          email: formData.email,
        },
      });
    } catch (err) {
      console.error('Customer registration error:', err);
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
        setError(bannerMsg || (Object.keys(mappedErrors).length > 0 ? 'Please fix the errors below.' : 'Registration failed.'));
      } else {
        setError('Registration failed. Please verify your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const customInputStyle = (hasError, hasLeftIcon = true, hasRightIcon = false) => ({
    width: '100%',
    paddingTop: '0.72rem',
    paddingBottom: '0.72rem',
    paddingLeft: hasLeftIcon ? '2.4rem' : '0.9rem',
    paddingRight: hasRightIcon ? '2.5rem' : '0.9rem',
    background: C.inputBg,
    border: `1.5px solid ${hasError ? C.red : C.border}`,
    borderRadius: '12px',
    color: '#FFFFFF',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  });

  return (
    <div style={{
      minHeight: 'calc(100vh - 72px)',
      background: C.bg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2.5rem 1rem',
      fontFamily: "'Inter', sans-serif",
    }}>
      <div style={{
        width: '100%',
        maxWidth: '540px',
        background: C.card,
        borderRadius: '24px',
        border: `1px solid ${C.border}`,
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
        padding: '2.5rem 2.25rem',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Glow ambient accent */}
        <div style={{
          position: 'absolute',
          top: '-50px',
          right: '-50px',
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 245, 160, 0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        {/* Title Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <h1 style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: '1.85rem',
            fontWeight: 800,
            color: '#FFFFFF',
            margin: 0,
            letterSpacing: '-0.02em',
          }}>
            Create Account
          </h1>
        </div>

        {/* Error notification banner */}
        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px',
            padding: '0.75rem 1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: C.red,
            fontSize: '0.85rem',
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={handleSubmit} noValidate>
          {/* First & Last Name */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.1rem' }}>
            <div>
              <label htmlFor="first_name" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.muted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                First Name
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="first_name"
                  type="text"
                  name="first_name"
                  placeholder="e.g. John"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  style={customInputStyle(fieldErrors.first_name, true, false)}
                />
                <User size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: C.textDim }} />
              </div>
              {fieldErrors.first_name && (
                <div style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {fieldErrors.first_name}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="last_name" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.muted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Last Name
              </label>
              <input
                id="last_name"
                type="text"
                name="last_name"
                placeholder="e.g. Doe"
                value={formData.last_name}
                onChange={handleChange}
                style={customInputStyle(fieldErrors.last_name, false, false)}
              />
              {fieldErrors.last_name && (
                <div style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {fieldErrors.last_name}
                </div>
              )}
            </div>
          </div>

          {/* Email */}
          <div style={{ marginBottom: '1.1rem' }}>
            <label htmlFor="email" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.muted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                required
                style={customInputStyle(fieldErrors.email, true, false)}
              />
              <Mail size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: C.textDim }} />
            </div>
            {fieldErrors.email && (
              <div style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {fieldErrors.email}
              </div>
            )}
          </div>

          {/* Phone */}
          <div style={{ marginBottom: '1.1rem' }}>
            <label htmlFor="phone" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.muted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Phone Number
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="phone"
                type="tel"
                name="phone"
                placeholder="+91 9876543210"
                value={formData.phone}
                onChange={handleChange}
                required
                style={customInputStyle(fieldErrors.phone, true, false)}
              />
              <Phone size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: C.textDim }} />
            </div>
            {fieldErrors.phone && (
              <div style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {fieldErrors.phone}
              </div>
            )}
          </div>

          {/* Passwords */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label htmlFor="password" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.muted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Min 6 chars"
                  value={formData.password}
                  onChange={handleChange}
                  minLength={6}
                  required
                  style={customInputStyle(fieldErrors.password, true, true)}
                />
                <Lock size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: C.textDim }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: C.textDim,
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {fieldErrors.password && (
                <div style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {fieldErrors.password}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="confirm_password" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.muted, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Confirm Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirm_password"
                  placeholder="Repeat password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  minLength={6}
                  required
                  style={customInputStyle(fieldErrors.confirm_password, true, true)}
                />
                <Lock size={15} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: C.textDim }} />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: C.textDim,
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {fieldErrors.confirm_password && (
                <div style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {fieldErrors.confirm_password}
                </div>
              )}
            </div>
          </div>

          {/* Live password requirements checklist */}
          {formData.password && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              marginBottom: '1.5rem',
              padding: '0.65rem 0.9rem',
              background: 'rgba(0, 245, 160, 0.04)',
              borderRadius: '10px',
              border: `1px solid ${C.border}`,
              fontSize: '0.78rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isMinLength ? C.neon : C.muted }}>
                <CheckCircle2 size={13} style={{ color: isMinLength ? C.neon : C.textDim }} /> Min 6 characters
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isNotNumeric ? C.neon : C.muted }}>
                <CheckCircle2 size={13} style={{ color: isNotNumeric ? C.neon : C.textDim }} /> Includes letters
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isMatching ? C.neon : C.muted, gridColumn: 'span 2' }}>
                <CheckCircle2 size={13} style={{ color: isMatching ? C.neon : C.textDim }} /> Passwords match
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.85rem',
              background: loading ? 'rgba(0, 245, 160, 0.4)' : 'linear-gradient(135deg, #00F5A0 0%, #00C97A 100%)',
              color: '#070D12',
              border: 'none',
              borderRadius: '12px',
              fontFamily: "'Outfit', sans-serif",
              fontSize: '1rem',
              fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: `0 0 18px ${C.neonGlow}`,
              transition: 'all 0.2s',
            }}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        {/* Sign In link */}
        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.88rem', color: C.muted }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: C.neon, fontWeight: 700, textDecoration: 'none' }}>
            Sign In
          </Link>
        </div>

        {/* Link to Service Center Register on the bottom */}
        <div style={{
          marginTop: '1.5rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          textAlign: 'center',
          fontSize: '0.84rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.4rem',
          flexWrap: 'wrap',
        }}>
          <Wrench size={14} style={{ color: C.neon }} />
          <span style={{ color: C.muted }}>Are you an auto workshop or garage?</span>
          <Link to="/register/service-center" style={{ color: C.neon, fontWeight: 700, textDecoration: 'none' }}>
            Register as Workshop
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterCustomer;
