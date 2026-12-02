import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/apiClient';
import { ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';

const VerifyOTP = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyOTP } = useAuth();

  const [email, setEmail] = useState(location.state?.email || '');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    location.state?.email
      ? `A 6-digit verification code has been sent to ${location.state.email}. Please check your inbox.`
      : ''
  );
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await verifyOTP(email, otpCode);
      if (user.role === 'ADMIN') {
        navigate('/admin');
      } else if (user.role === 'SERVICE_CENTER') {
        navigate('/service-center');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      const detail = err.response?.data?.otp_code || err.response?.data?.email || 'Invalid verification code.';
      setError(Array.isArray(detail) ? detail[0] : detail);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError('Please enter your email to resend OTP.');
      return;
    }
    setResending(true);
    setError('');
    try {
      await apiClient.post('/auth/resend-otp/', { email });
      setSuccessMsg(`A fresh 6-digit verification code has been sent to ${email}. Please check your inbox.`);
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.detail || err.response?.data?.email || 'Failed to resend OTP. Make sure the email is registered.';
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="container" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem 2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            display: 'inline-flex',
            padding: '0.85rem',
            background: 'rgba(16, 185, 129, 0.15)',
            color: 'var(--accent-green)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1rem',
          }}>
            <ShieldCheck size={28} />
          </div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Verify Account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            We've sent a 6-digit verification code to your email. Enter it below to activate your account.
          </p>
        </div>

        {successMsg && (
          <div className="alert alert-success">
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-danger">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Registered Email</label>
            <input
              type="email"
              className="form-control"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>6-Digit Verification Code</label>
            <input
              type="text"
              maxLength={6}
              className="form-control"
              placeholder="e.g. 123456"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              required
              style={{
                letterSpacing: '0.35em',
                textAlign: 'center',
                fontSize: '1.25rem',
                fontWeight: 700,
              }}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.85rem' }}
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--accent-cyan)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontWeight: 500,
            }}
          >
            <RefreshCw size={14} className={resending ? 'spin' : ''} />
            {resending ? 'Sending...' : 'Resend Code'}
          </button>

          <Link to="/login" style={{ color: 'var(--text-muted)' }}>
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;
