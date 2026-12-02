import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import {
  Car,
  Calendar,
  AlertTriangle,
  FileText,
  PlusCircle,
  CheckCircle,
  Clock,
  Building,
  Search,
  MapPin,
  Phone,
  Wrench,
  Check,
  ArrowRight,
  Star,
  Sparkles,
  ClipboardCheck,
  X,
  Zap,
  TrendingUp,
  Shield,
  ChevronRight,
} from 'lucide-react';

/* ─── Keyframe animations injected once ────────────────────────────── */
const injectKeyframes = () => {
  if (document.getElementById('cd-keyframes')) return;
  const style = document.createElement('style');
  style.id = 'cd-keyframes';
  style.textContent = `
    @keyframes cd-fade-up {
      from { opacity: 0; transform: translateY(28px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes cd-glow-pulse {
      0%, 100% { box-shadow: 0 0 18px rgba(0,245,160,0.35); }
      50%       { box-shadow: 0 0 36px rgba(0,245,160,0.65); }
    }
    @keyframes cd-scan-line {
      0%   { transform: translateY(-100%); }
      100% { transform: translateY(400%); }
    }
    @keyframes cd-neon-flicker {
      0%,100% { opacity:1; } 92%{ opacity:1; } 93%{ opacity:0.7; } 95%{ opacity:1; }
    }
    @keyframes cd-spin-slow { to { transform: rotate(360deg); } }
    @keyframes cd-counter-up {
      from { opacity: 0; transform: scale(0.7); }
      to   { opacity: 1; transform: scale(1); }
    }
    .cd-stat-card:hover .cd-stat-arrow { background:#00F5A0!important; color:#070D12!important; border-color:#00F5A0!important; transform:translateX(3px)!important; box-shadow:0 0 14px rgba(0,245,160,0.5)!important; }
    .cd-workshop-card:hover .cd-ws-arrow { background:#00F5A0!important; color:#070D12!important; border-color:#00F5A0!important; }
  `;
  document.head.appendChild(style);
};

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [serviceCenters, setServiceCenters] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [recFilter, setRecFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [viewingRecord, setViewingRecord] = useState(null);

  useEffect(() => {
    injectKeyframes();
    const loadDashboardData = async () => {
      try {
        const [vRes, rRes, bRes, iRes, scRes] = await Promise.all([
          apiClient.get('/vehicles/'),
          apiClient.get('/maintenance/records/recommendations/'),
          apiClient.get('/bookings/'),
          apiClient.get('/invoices/'),
          apiClient.get('/service-centers/'),
        ]);
        setVehicles(vRes.data);
        setRecommendations(rRes.data);
        setBookings(bRes.data);
        setInvoices(iRes.data);
        setServiceCenters(scRes.data);
      } catch (err) {
        console.error('Error loading customer dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, []);

  const overdueCount = recommendations.filter((r) => r.urgency === 'CRITICAL').length;
  const dueSoonCount = recommendations.filter((r) => r.urgency === 'HIGH').length;
  const pendingInvoices = invoices.filter((i) => !i.is_paid).length;
  const uniqueCities = Array.from(new Set(serviceCenters.map((sc) => sc.city).filter(Boolean))).sort();

  const filteredCenters = serviceCenters.filter((sc) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || (
      sc.name.toLowerCase().includes(q) ||
      sc.city.toLowerCase().includes(q) ||
      (sc.address && sc.address.toLowerCase().includes(q)) ||
      (sc.services_offered && sc.services_offered.toLowerCase().includes(q)) ||
      (sc.description && sc.description.toLowerCase().includes(q))
    );
    const matchesCity = selectedCity === 'ALL' || sc.city.toLowerCase() === selectedCity.toLowerCase();
    return matchesSearch && matchesCity;
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid rgba(0,245,160,0.2)', borderTopColor: '#00F5A0', animation: 'cd-spin-slow 0.9s linear infinite' }} />
        <p style={{ color: '#8E9EAA', fontSize: '0.95rem', fontWeight: 500 }}>Loading your garage…</p>
      </div>
    );
  }

  /* ─── Urgency color helper ─────────────────────────── */
  const urgencyColor = (u) => u === 'CRITICAL' ? '#EF4444' : u === 'HIGH' ? '#F59E0B' : '#00F5A0';
  const urgencyBg = (u) => u === 'CRITICAL' ? 'rgba(239,68,68,0.12)' : u === 'HIGH' ? 'rgba(245,158,11,0.12)' : 'rgba(0,245,160,0.12)';
  const urgencyBorder = (u) => u === 'CRITICAL' ? 'rgba(239,68,68,0.3)' : u === 'HIGH' ? 'rgba(245,158,11,0.3)' : 'rgba(0,245,160,0.3)';

  return (
    <div className="fade-in" style={{ background: 'transparent' }}>

      {/* ═══════════════════════════════════════════════════════════════
          HERO SECTION — full-bleed, edge-to-edge, no card wrapper
         ═══════════════════════════════════════════════════════════════ */}
      <div style={{
        position: 'relative',
        width: '100%',
        minHeight: '460px',
        overflow: 'hidden',
        borderBottom: '1px solid rgba(0,245,160,0.14)',
      }}>
        {/* BG: sporty car photo */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `url('/sporty-car-hero.jpg'), url('/dashboard-hero-bg.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center right',
          zIndex: 0,
        }} />

        {/* Gradient overlays — dark on left, transparent on right */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(100deg, #060C13 0%, rgba(6,12,19,0.95) 35%, rgba(6,12,19,0.65) 60%, rgba(6,12,19,0.1) 90%, transparent 100%)',
          zIndex: 1,
        }} />
        {/* Bottom fade */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: '140px',
          background: 'linear-gradient(to top, #070D12 0%, transparent 100%)',
          zIndex: 2,
        }} />
        {/* Neon top accent line */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
          background: 'linear-gradient(90deg, transparent 0%, #00F5A0 30%, #00D084 60%, transparent 100%)',
          opacity: 0.6, zIndex: 3,
        }} />
        {/* Scan line animation */}
        <div style={{
          position: 'absolute', left: 0, right: 0, height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(0,245,160,0.4), transparent)',
          animation: 'cd-scan-line 4s linear infinite',
          zIndex: 2, pointerEvents: 'none',
        }} />
        {/* Corner grid pattern */}
        <div style={{
          position: 'absolute', top: 0, right: 0, width: '320px', height: '320px',
          backgroundImage: 'linear-gradient(rgba(0,245,160,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,160,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          zIndex: 1, opacity: 0.5,
          maskImage: 'radial-gradient(circle at top right, black 30%, transparent 70%)',
          WebkitMaskImage: 'radial-gradient(circle at top right, black 30%, transparent 70%)',
        }} />

        {/* Content */}
        <div style={{
          position: 'relative', zIndex: 4,
          maxWidth: '1440px', margin: '0 auto',
          padding: '2.75rem 1rem 0',
          display: 'flex', flexDirection: 'column',
          minHeight: '460px',
        }}>
          {/* Top Row: Title + Action Buttons */}
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem',
            marginBottom: 'auto',
          }}>
            {/* Left: Title block */}
            <div style={{ animation: 'cd-fade-up 0.6s ease both' }}>

              <h1 style={{
                fontSize: 'clamp(2rem, 4vw, 2.8rem)',
                fontWeight: 900,
                color: '#FFFFFF',
                margin: 0,
                lineHeight: 1.1,
                fontFamily: 'Outfit, sans-serif',
                letterSpacing: '-0.03em',
                textShadow: '0 2px 20px rgba(0,0,0,0.6)',
              }}>
                Your Garage,{' '}
                <span style={{
                  color: '#00F5A0',
                  textShadow: '0 0 30px rgba(0,245,160,0.6)',
                  fontStyle: 'italic',
                }}>
                  Redefined.
                </span>
              </h1>
              <p style={{
                color: '#94A3B8',
                fontSize: '1rem',
                margin: '0.75rem 0 0 0',
                maxWidth: '500px',
                lineHeight: 1.6,
                fontWeight: 400,
              }}>
                One platform for vehicle health tracking, smart service reminders, and instant workshop bookings.
              </p>
              {/* Neon speed underline */}
              <div style={{
                height: '3px', width: '80px',
                background: 'linear-gradient(90deg, #00F5A0, transparent)',
                borderRadius: '9999px', marginTop: '14px',
                boxShadow: '0 0 14px rgba(0,245,160,0.7)',
              }} />
            </div>

            {/* Right: Action Buttons */}
            <div style={{
              display: 'flex', gap: '0.75rem', alignItems: 'center',
              flexWrap: 'wrap',
              animation: 'cd-fade-up 0.6s 0.15s ease both',
            }}>
              <Link
                to="/vehicles"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
                  background: 'rgba(10,20,30,0.75)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  backdropFilter: 'blur(12px)',
                  color: '#E2E8F0',
                  fontWeight: 600, fontSize: '0.9rem',
                  padding: '0.65rem 1.4rem',
                  borderRadius: '9999px',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#00F5A0'; e.currentTarget.style.color = '#00F5A0'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.18)'; e.currentTarget.style.color = '#E2E8F0'; }}
              >
                <Car size={16} /> Manage Vehicles
              </Link>
              <Link
                to="/book"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
                  background: 'linear-gradient(135deg, #00F5A0 0%, #00C97A 100%)',
                  color: '#061912',
                  fontWeight: 700, fontSize: '0.9rem',
                  padding: '0.65rem 1.5rem',
                  borderRadius: '9999px',
                  textDecoration: 'none',
                  boxShadow: '0 0 24px rgba(0,245,160,0.45)',
                  transition: 'all 0.2s ease',
                  animation: 'cd-glow-pulse 3s ease infinite',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 0 36px rgba(0,245,160,0.7)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 0 24px rgba(0,245,160,0.45)'; }}
              >
                <Calendar size={16} /> Book Service
              </Link>
            </div>
          </div>

          {/* Stat Cards row — sits at the bottom of the hero */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1rem',
            marginTop: '2.5rem',
            paddingBottom: '2rem',
            animation: 'cd-fade-up 0.7s 0.25s ease both',
          }}>
            {[
              { label: 'Registered Vehicles', value: vehicles.length, icon: Car, to: '/vehicles', color: '#00F5A0' },
              { label: 'Total Bookings', value: bookings.length, icon: Calendar, to: '/book', color: '#00F5A0' },
              { label: 'Unpaid Invoices', value: pendingInvoices, icon: FileText, to: '/invoices', color: pendingInvoices > 0 ? '#EF4444' : '#00F5A0' },
            ].map(({ label, value, icon: Icon, to, color }) => (
              <Link key={label} to={to} style={{ textDecoration: 'none' }}>
                <div
                  className="cd-stat-card"
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1.1rem 1.3rem',
                    background: 'rgba(8,16,24,0.82)',
                    backdropFilter: 'blur(14px)',
                    border: `1px solid ${color === '#EF4444' ? 'rgba(239,68,68,0.3)' : 'rgba(0,245,160,0.2)'}`,
                    borderRadius: '16px',
                    boxShadow: '0 8px 28px rgba(0,0,0,0.5)',
                    cursor: 'pointer',
                    transition: 'all 0.25s cubic-bezier(0.16,1,0.3,1)',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 16px 36px rgba(0,0,0,0.65), 0 0 20px ${color}30`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = color === '#EF4444' ? 'rgba(239,68,68,0.3)' : 'rgba(0,245,160,0.2)'; e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.5)'; }}
                >
                  {/* Stripe accent */}
                  <div style={{
                    position: 'absolute', right: 0, top: 0, bottom: 0, width: '120px',
                    backgroundImage: 'repeating-linear-gradient(-55deg, transparent, transparent 9px, rgba(0,245,160,0.05) 9px, rgba(0,245,160,0.05) 18px)',
                    pointerEvents: 'none',
                  }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', zIndex: 1 }}>
                    <div style={{
                      width: '48px', height: '48px', borderRadius: '14px', flexShrink: 0,
                      background: `linear-gradient(135deg, ${color}22, ${color}40)`,
                      border: `1px solid ${color}60`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color,
                      boxShadow: `0 0 16px ${color}30`,
                    }}>
                      <Icon size={22} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.78rem', color: '#8E9EAA', fontWeight: 500, marginBottom: '2px' }}>{label}</div>
                      <div style={{
                        fontSize: '2rem', fontWeight: 900, color: '#FFFFFF',
                        lineHeight: 1, fontFamily: 'Outfit, sans-serif',
                        animation: 'cd-counter-up 0.4s ease both',
                      }}>{value}</div>
                    </div>
                  </div>
                  <div
                    className="cd-stat-arrow"
                    style={{
                      width: '34px', height: '34px', borderRadius: '50%', flexShrink: 0,
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#94A3B8', zIndex: 2,
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <ArrowRight size={15} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          MAIN CONTENT
         ═══════════════════════════════════════════════════════════════ */}
      <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '2.5rem 1rem 4rem' }}>

        {/* ── Service Centers (Placed Before AI Predictions) ── */}
        <section style={{ marginBottom: '2.5rem', animation: 'cd-fade-up 0.6s 0.1s ease both' }}>
          <div style={{
            background: 'linear-gradient(145deg, rgba(10,20,30,0.95), rgba(6,12,19,0.98))',
            border: '1px solid rgba(0,245,160,0.18)',
            borderRadius: '24px',
            padding: '2rem',
            boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
            position: 'relative', overflow: 'hidden',
          }}>
            {/* Corner accent */}
            <div style={{
              position: 'absolute', top: 0, right: 0, width: '200px', height: '200px',
              background: 'radial-gradient(circle at top right, rgba(0,245,160,0.06), transparent 70%)',
              pointerEvents: 'none',
            }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.3rem' }}>
                  <div style={{
                    width: '38px', height: '38px', borderRadius: '11px',
                    background: 'rgba(0,245,160,0.14)', border: '1px solid rgba(0,245,160,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00F5A0',
                  }}>
                    <Building size={20} />
                  </div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                    Authorized Service Centers &amp; Workshops
                  </h2>
                </div>
                <p style={{ color: '#64748B', fontSize: '0.84rem', marginLeft: '52px' }}>
                  Verified garages · instant booking · transparent pricing
                </p>
              </div>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                background: 'rgba(0,245,160,0.1)', border: '1px solid rgba(0,245,160,0.3)',
                color: '#00F5A0', fontSize: '0.72rem', fontWeight: 700,
                padding: '0.35rem 0.9rem', borderRadius: '9999px',
                letterSpacing: '0.05em',
                boxShadow: '0 0 12px rgba(0,245,160,0.2)',
              }}>
                <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#00F5A0', boxShadow: '0 0 8px #00F5A0' }} />
                {filteredCenters.length} WORKSHOPS LIVE
              </span>
            </div>

            {/* Search + Filter */}
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '260px' }}>
                <Search size={15} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#4A5568' }} />
                <input
                  type="text"
                  placeholder="Search workshops, city, service…"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%', paddingLeft: '2.6rem',
                    padding: '0.72rem 1rem 0.72rem 2.6rem',
                    background: 'rgba(8,16,24,0.85)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px', color: '#FFFFFF',
                    fontSize: '0.88rem', outline: 'none',
                    transition: 'border-color 0.2s',
                  }}
                  onFocus={e => e.target.style.borderColor = 'rgba(0,245,160,0.5)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {['ALL', ...uniqueCities].map(city => (
                  <button key={city} type="button"
                    onClick={() => setSelectedCity(city)}
                    style={{
                      padding: '0.42rem 1rem', borderRadius: '9999px',
                      fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
                      border: selectedCity === city ? '1px solid #00F5A0' : '1px solid rgba(255,255,255,0.1)',
                      background: selectedCity === city ? '#00F5A0' : 'rgba(255,255,255,0.04)',
                      color: selectedCity === city ? '#070D12' : '#94A3B8',
                      boxShadow: selectedCity === city ? '0 0 14px rgba(0,245,160,0.4)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {city === 'ALL' ? 'All Cities' : city}
                  </button>
                ))}
              </div>
            </div>

            {/* Workshops Grid */}
            {filteredCenters.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
                <Building size={42} style={{ marginBottom: '0.75rem', opacity: 0.4 }} />
                <p style={{ color: '#FFFFFF', fontWeight: 600 }}>No workshops match your search.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '1.1rem' }}>
                {filteredCenters.map(sc => (
                  <div
                    key={sc.id}
                    className="cd-workshop-card"
                    style={{
                      display: 'flex', flexDirection: 'column',
                      background: 'rgba(8,16,24,0.85)',
                      border: '1px solid rgba(0,245,160,0.14)',
                      borderRadius: '18px',
                      overflow: 'hidden',
                      transition: 'all 0.25s ease',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,245,160,0.5)'; e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(0,0,0,0.6), 0 0 20px rgba(0,245,160,0.1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(0,245,160,0.14)'; e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}
                  >
                    {/* Top Banner Photo */}
                    <div style={{
                      width: '100%', height: '140px',
                      background: 'linear-gradient(135deg, rgba(0,245,160,0.08), rgba(6,12,19,0.9))',
                      position: 'relative', overflow: 'hidden', flexShrink: 0,
                    }}>
                      {sc.profile_photo_url || sc.profile_photo ? (
                        <img
                          src={sc.profile_photo_url || sc.profile_photo}
                          alt={sc.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{
                          width: '100%', height: '100%',
                          display: 'flex', flexDirection: 'column',
                          alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                          background: 'linear-gradient(135deg, rgba(0,245,160,0.06) 0%, rgba(6,12,19,0.95) 100%)',
                        }}>
                          <Building size={36} style={{ color: '#00F5A0', opacity: 0.5 }} />
                        </div>
                      )}
                      {/* Overlay gradient at bottom of photo */}
                      <div style={{
                        position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%',
                        background: 'linear-gradient(to top, rgba(8,16,24,0.95), transparent)',
                      }} />
                      {/* Verified badge on photo */}
                      <span style={{
                        position: 'absolute', top: '10px', right: '10px',
                        fontSize: '0.6rem', fontWeight: 700, color: '#00F5A0',
                        background: 'rgba(6,12,19,0.85)', border: '1px solid rgba(0,245,160,0.4)',
                        padding: '0.2rem 0.55rem', borderRadius: '9999px',
                        display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                        backdropFilter: 'blur(8px)',
                      }}>
                        <Check size={9} /> VERIFIED
                      </span>
                      {/* Rating on photo bottom */}
                      <div style={{
                        position: 'absolute', bottom: '8px', left: '12px',
                        display: 'flex', alignItems: 'center', gap: '0.3rem',
                        fontSize: '0.76rem',
                      }}>
                        <Star size={12} fill="#F59E0B" style={{ color: '#F59E0B' }} />
                        <span style={{ color: '#FFFFFF', fontWeight: 700 }}>4.8</span>
                        <span style={{ color: '#94A3B8', fontSize: '0.7rem' }}>(120+ reviews)</span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div style={{ padding: '1rem 1.15rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF', margin: 0, lineHeight: 1.2 }}>
                        {sc.name}
                      </h3>
                      <p style={{
                        color: '#8E9EAA', fontSize: '0.8rem',
                        display: 'flex', alignItems: 'flex-start', gap: '0.3rem', margin: 0,
                      }}>
                        <MapPin size={13} style={{ color: '#00F5A0', flexShrink: 0, marginTop: '1px' }} />
                        <span>{sc.city}{sc.address ? ` • ${sc.address}` : ''}</span>
                      </p>
                      {sc.opening_time && (
                        <p style={{ color: '#64748B', fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: '0.3rem', margin: 0 }}>
                          <Clock size={12} style={{ flexShrink: 0 }} />
                          {sc.opening_time.slice(0, 5)} – {sc.closing_time?.slice(0, 5) || '18:00'}
                        </p>
                      )}
                    </div>

                    {/* Book Button */}
                    <div style={{ padding: '0 1.15rem 1.1rem' }}>
                      <Link
                        to={`/book?service_center_id=${sc.id}`}
                        className="cd-ws-arrow"
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                          width: '100%', padding: '0.6rem 1rem',
                          background: 'rgba(0,245,160,0.08)',
                          border: '1px solid rgba(0,245,160,0.25)',
                          borderRadius: '10px',
                          color: '#00F5A0', fontWeight: 700, fontSize: '0.84rem',
                          textDecoration: 'none',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#00F5A0'; e.currentTarget.style.color = '#061912'; e.currentTarget.style.boxShadow = '0 0 18px rgba(0,245,160,0.4)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,245,160,0.08)'; e.currentTarget.style.color = '#00F5A0'; e.currentTarget.style.boxShadow = 'none'; }}
                      >
                        Book Now <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── Maintenance Recommendations (AI Section) ── */}
        {recommendations.length > 0 && (
          <section style={{ marginBottom: '2.5rem', animation: 'cd-fade-up 0.6s 0.2s ease both' }}>
            <div style={{
              background: 'linear-gradient(145deg, rgba(10,20,30,0.95), rgba(6,12,19,0.98))',
              border: '1px solid rgba(0,245,160,0.22)',
              borderRadius: '24px',
              padding: '2rem',
              boxShadow: '0 20px 50px rgba(0,0,0,0.6), 0 0 30px rgba(0,245,160,0.06)',
              position: 'relative', overflow: 'hidden',
            }}>
              <div style={{
                position: 'absolute', top: 0, right: 0, width: '280px', height: '200px',
                background: 'radial-gradient(circle at top right, rgba(0,245,160,0.08), transparent 70%)',
                pointerEvents: 'none',
              }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.3rem' }}>
                    <div style={{
                      width: '38px', height: '38px', borderRadius: '11px',
                      background: 'rgba(0,245,160,0.14)', border: '1px solid rgba(0,245,160,0.3)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00F5A0',
                      boxShadow: '0 0 14px rgba(0,245,160,0.3)',
                    }}>
                      <Sparkles size={20} />
                    </div>
                    <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#FFFFFF', margin: 0, letterSpacing: '-0.01em' }}>
                      AI Maintenance Predictions &amp; Health Insights
                    </h2>
                  </div>
                  <p style={{ color: '#8E9EAA', fontSize: '0.84rem', marginLeft: '50px', margin: 0 }}>
                    Real-time algorithmic forecasts calculated from your vehicle's odometer reading and verified service history
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {[
                    { key: 'ALL', label: `All Predictions (${recommendations.length})` },
                    ...(recommendations.some(r => r.vehicle_type === 'TWO_WHEELER') ? [{ key: 'TWO_WHEELER', label: `🏍 2-Wheelers (${recommendations.filter(r => r.vehicle_type === 'TWO_WHEELER').length})` }] : []),
                    ...(recommendations.some(r => r.vehicle_type === 'FOUR_WHEELER') ? [{ key: 'FOUR_WHEELER', label: `🚗 4-Wheelers (${recommendations.filter(r => r.vehicle_type === 'FOUR_WHEELER').length})` }] : []),
                  ].map(({ key, label }) => (
                    <button key={key} type="button" onClick={() => setRecFilter(key)} style={{
                      padding: '0.45rem 1rem', borderRadius: '9999px',
                      fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer',
                      border: recFilter === key ? '1px solid #00F5A0' : '1px solid rgba(255,255,255,0.1)',
                      background: recFilter === key ? '#00F5A0' : 'rgba(255,255,255,0.04)',
                      color: recFilter === key ? '#070D12' : '#94A3B8',
                      boxShadow: recFilter === key ? '0 0 14px rgba(0,245,160,0.35)' : 'none',
                      transition: 'all 0.15s ease',
                    }}>{label}</button>
                  ))}
                </div>
              </div>

              {/* Recommendation Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {recommendations
                  .filter(rec => recFilter === 'ALL' || rec.vehicle_type === recFilter)
                  .map((rec, idx) => (
                    <div key={idx} style={{
                      display: 'flex', alignItems: 'center', gap: '1.15rem',
                      padding: '1.15rem 1.4rem',
                      background: 'rgba(8,16,24,0.75)',
                      border: `1px solid ${urgencyBorder(rec.urgency)}`,
                      borderRadius: '16px',
                      position: 'relative', overflow: 'hidden',
                      transition: 'all 0.2s ease',
                    }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(10,20,30,0.95)'; e.currentTarget.style.transform = 'translateX(4px)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(8,16,24,0.75)'; e.currentTarget.style.transform = ''; }}
                    >
                      {/* Left urgency bar */}
                      <div style={{
                        position: 'absolute', left: 0, top: 0, bottom: 0, width: '4px',
                        background: urgencyColor(rec.urgency),
                        boxShadow: `0 0 12px ${urgencyColor(rec.urgency)}`,
                        borderRadius: '0 2px 2px 0',
                      }} />

                      {/* Vehicle type icon */}
                      <div style={{
                        width: '46px', height: '46px', borderRadius: '13px', flexShrink: 0,
                        background: urgencyBg(rec.urgency),
                        border: `1px solid ${urgencyBorder(rec.urgency)}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.35rem',
                      }}>
                        {rec.vehicle_type === 'TWO_WHEELER' ? '🏍' : '🚗'}
                      </div>

                      {/* Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                          <span style={{ fontWeight: 800, color: '#FFFFFF', fontSize: '0.98rem' }}>{rec.vehicle_model}</span>
                          <span style={{
                            fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase',
                            background: urgencyBg(rec.urgency), color: urgencyColor(rec.urgency),
                            border: `1px solid ${urgencyBorder(rec.urgency)}`,
                            padding: '0.15rem 0.6rem', borderRadius: '9999px',
                          }}>{rec.status || rec.urgency}</span>
                        </div>
                        <div style={{ fontWeight: 700, color: '#00F5A0', fontSize: '0.92rem' }}>{rec.service_type}</div>
                        <div style={{ fontSize: '0.78rem', color: '#8E9EAA', marginTop: '3px', lineHeight: 1.35 }}>{rec.description}</div>
                      </div>

                      {/* Due info */}
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '0.92rem', color: rec.km_remaining <= 0 ? '#EF4444' : (rec.urgency === 'HIGH' ? '#F59E0B' : '#00F5A0') }}>
                          {rec.km_remaining <= 0 ? `${Math.abs(rec.km_remaining).toLocaleString()} km overdue` : `${rec.km_remaining.toLocaleString()} km left`}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#8E9EAA', marginTop: '3px' }}>Due: <strong style={{ color: '#E2E8F0' }}>{rec.due_date}</strong></div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '2px' }}>Interval: Every {rec.interval_km.toLocaleString()} km</div>
                      </div>

                      {/* Book CTA */}
                      <Link
                        to={`/book?vehicle_id=${rec.vehicle_id}&service_type=${encodeURIComponent(rec.service_type)}`}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                          background: 'linear-gradient(135deg, #00F5A0, #00C97A)',
                          color: '#061912', fontWeight: 800, fontSize: '0.8rem',
                          padding: '0.55rem 1.15rem', borderRadius: '9999px',
                          textDecoration: 'none', flexShrink: 0,
                          boxShadow: '0 0 16px rgba(0,245,160,0.3)',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 0 24px rgba(0,245,160,0.6)'; e.currentTarget.style.transform = 'scale(1.04)'; }}
                        onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 0 16px rgba(0,245,160,0.3)'; e.currentTarget.style.transform = ''; }}
                      >
                        Book Now <ChevronRight size={14} />
                      </Link>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        )}

        {/* ── Recent Bookings + Invoices ── */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px,1fr))',
          gap: '1.5rem',
          animation: 'cd-fade-up 0.6s 0.3s ease both',
        }}>
          {/* Bookings Card */}
          <div style={{
            background: 'linear-gradient(145deg, rgba(10,20,30,0.95), rgba(6,12,19,0.98))',
            border: '1px solid rgba(0,245,160,0.18)',
            borderRadius: '24px', padding: '1.75rem',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(0,245,160,0.12)', border: '1px solid rgba(0,245,160,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00F5A0' }}>
                  <Calendar size={18} />
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>Recent Bookings</h3>
              </div>
              <Link to="/book" style={{ fontSize: '0.82rem', color: '#00F5A0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                + New <ChevronRight size={14} />
              </Link>
            </div>

            {bookings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                <Calendar size={36} style={{ marginBottom: '0.5rem', opacity: 0.3 }} />
                <p style={{ fontSize: '0.88rem' }}>No bookings yet.</p>
                <Link to="/book" className="btn btn-primary btn-sm" style={{ marginTop: '0.75rem', borderRadius: '9999px' }}>Book Now</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                {bookings.slice(0, 5).map((b, i) => (
                  <div key={b.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '0.9rem 0',
                    borderBottom: i < Math.min(bookings.length, 5) - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                  }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, color: '#FFFFFF', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.service_type}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>
                        {b.service_center_details?.name} · {b.booking_date}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                      {b.service_record && (
                        <button type="button" onClick={() => setViewingRecord({ ...b.service_record, booking: b })} style={{
                          background: 'rgba(0,245,160,0.1)', color: '#00F5A0',
                          border: '1px solid rgba(0,245,160,0.25)',
                          fontSize: '0.7rem', fontWeight: 600,
                          padding: '3px 8px', borderRadius: '7px', cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: '3px',
                        }}>
                          <ClipboardCheck size={11} /> Log
                        </button>
                      )}
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 700, padding: '3px 8px', borderRadius: '9999px',
                        background: b.status === 'COMPLETED' ? 'rgba(0,245,160,0.12)' : b.status === 'CANCELLED' ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)',
                        color: b.status === 'COMPLETED' ? '#00F5A0' : b.status === 'CANCELLED' ? '#EF4444' : '#F59E0B',
                        border: `1px solid ${b.status === 'COMPLETED' ? 'rgba(0,245,160,0.3)' : b.status === 'CANCELLED' ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)'}`,
                      }}>{b.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Invoices Card */}
          <div style={{
            background: 'linear-gradient(145deg, rgba(10,20,30,0.95), rgba(6,12,19,0.98))',
            border: '1px solid rgba(0,245,160,0.18)',
            borderRadius: '24px', padding: '1.75rem',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: pendingInvoices > 0 ? 'rgba(239,68,68,0.12)' : 'rgba(0,245,160,0.12)', border: `1px solid ${pendingInvoices > 0 ? 'rgba(239,68,68,0.3)' : 'rgba(0,245,160,0.25)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: pendingInvoices > 0 ? '#EF4444' : '#00F5A0' }}>
                  <FileText size={18} />
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>Invoices & Billing</h3>
              </div>
              <Link to="/invoices" style={{ fontSize: '0.82rem', color: '#00F5A0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                View All <ChevronRight size={14} />
              </Link>
            </div>

            {invoices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                <FileText size={36} style={{ marginBottom: '0.5rem', opacity: 0.3 }} />
                <p style={{ fontSize: '0.88rem' }}>No invoices yet.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {invoices.slice(0, 5).map((inv, i) => (
                  <div key={inv.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '0.9rem 0',
                    borderBottom: i < Math.min(invoices.length, 5) - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                  }}>
                    <div>
                      <div style={{ fontWeight: 600, color: '#FFFFFF', fontSize: '0.9rem' }}>Invoice #{inv.id}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>₹{inv.total_amount} · {inv.vehicle_info}</div>
                    </div>
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 700, padding: '3px 10px', borderRadius: '9999px',
                      background: inv.is_paid ? 'rgba(0,245,160,0.12)' : 'rgba(239,68,68,0.12)',
                      color: inv.is_paid ? '#00F5A0' : '#EF4444',
                      border: `1px solid ${inv.is_paid ? 'rgba(0,245,160,0.3)' : 'rgba(239,68,68,0.3)'}`,
                    }}>{inv.is_paid ? '✓ Paid' : 'Unpaid'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Service Record Modal ── */}
      {viewingRecord && createPortal(
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 99999, padding: '1.5rem',
        }}>
          <div style={{
            width: '100%', maxWidth: '520px',
            background: 'linear-gradient(145deg, #0C1824, #07101A)',
            border: '1px solid rgba(0,245,160,0.25)',
            borderRadius: '22px',
            maxHeight: '90vh', overflowY: 'auto',
            padding: '2rem',
            boxShadow: '0 30px 70px rgba(0,0,0,0.8), 0 0 40px rgba(0,245,160,0.1)',
            animation: 'cd-fade-up 0.3s ease both',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(0,245,160,0.12)', border: '1px solid rgba(0,245,160,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00F5A0' }}>
                  <ClipboardCheck size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, color: '#FFFFFF' }}>Service Logbook</h2>
                  <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{viewingRecord.booking?.service_center_details?.name || 'Service Center'}</span>
                </div>
              </div>
              <button type="button" onClick={() => setViewingRecord(null)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#94A3B8', cursor: 'pointer', padding: '6px 8px', display: 'flex' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {[
                { label: 'Service Performed', value: viewingRecord.service_type },
                { label: 'Odometer at Service', value: `${viewingRecord.mileage_at_service} km`, accent: true },
                { label: 'Date Completed', value: viewingRecord.completion_date },
                { label: 'Workshop', value: viewingRecord.booking?.service_center_details?.name || '—' },
              ].map(({ label, value, accent }) => (
                <div key={label} style={{ background: 'rgba(6,12,19,0.8)', borderRadius: '12px', padding: '0.85rem 1rem', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>{label}</div>
                  <div style={{ fontWeight: 700, fontSize: accent ? '1.1rem' : '0.9rem', color: accent ? '#00F5A0' : '#FFFFFF' }}>{value}</div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>Workshop Notes</div>
              <div style={{ background: 'rgba(6,12,19,0.8)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '1rem', fontSize: '0.88rem', color: '#E2E8F0', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {viewingRecord.work_performed}
              </div>
            </div>

            {viewingRecord.next_due_mileage && (
              <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '12px', padding: '0.85rem 1rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#F59E0B', textTransform: 'uppercase', marginBottom: '2px' }}>⚡ Next Recommended Service</div>
                <div style={{ fontSize: '0.84rem', color: '#FCD34D' }}>
                  Due at <strong>{viewingRecord.next_due_mileage} km</strong>{viewingRecord.next_due_date ? ` or by ${viewingRecord.next_due_date}` : ''}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setViewingRecord(null)} style={{
                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: '10px', color: '#FFFFFF', fontWeight: 600,
                padding: '0.6rem 1.5rem', cursor: 'pointer', fontSize: '0.9rem',
                transition: 'all 0.2s ease',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,245,160,0.4)'; e.currentTarget.style.color = '#00F5A0'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)'; e.currentTarget.style.color = '#FFFFFF'; }}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default CustomerDashboard;
