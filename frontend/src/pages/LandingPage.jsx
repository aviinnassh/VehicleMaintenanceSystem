import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Wrench,
  Shield,
  Calendar,
  Bell,
  ChevronRight,
  CheckCircle2,
  Activity,
  Gauge,
  Sparkles,
  Zap,
  MapPin,
  Clock,
  CreditCard,
  Check
} from 'lucide-react';

const LandingPage = () => {
  const { isAuthenticated, user, loading } = useAuth();

  // If already logged in, redirect directly to user dashboard
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading session...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    if (user?.role === 'ADMIN' || user?.is_staff || user?.is_superuser) {
      return <Navigate to="/admin" replace />;
    }
    if (user?.role === 'SERVICE_CENTER') {
      return <Navigate to="/service-center" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  const getDashboardLink = () => {
    return '/register';
  };

  return (
    <div style={{ overflowX: 'hidden' }}>
      {/* Hero Section */}
      <section style={{
        position: 'relative',
        padding: '4.5rem 1.5rem 2.5rem',
        maxWidth: '1240px',
        margin: '0 auto',
      }}>
        {/* Subtle decorative glow orb */}
        <div style={{
          position: 'absolute',
          top: '-10%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '650px',
          height: '350px',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(6, 182, 212, 0.08) 50%, transparent 70%)',
          filter: 'blur(50px)',
          zIndex: 0,
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: '920px', margin: '0 auto' }}>

          {/* Headline */}
          <h1 style={{
            fontSize: 'clamp(2.5rem, 5vw, 3.75rem)',
            lineHeight: '1.12',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, var(--color-deep-teal) 30%, var(--color-primary-emerald) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            Automated Vehicle Maintenance & Predictive Service Recommendations
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: '1.18rem',
            color: 'var(--text-muted)',
            maxWidth: '740px',
            margin: '0 auto 2.5rem',
            lineHeight: '1.65',
          }}>
            Stay ahead of breakdowns with smart mileage-based maintenance alerts, verified service center booking, digital service logs, and transparent invoicing.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '3.5rem' }}>
            <Link
              to={getDashboardLink()}
              className="btn btn-primary"
              style={{
                padding: '0.95rem 2.2rem',
                fontSize: '1.05rem',
                borderRadius: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.6rem',
                boxShadow: '0 8px 25px rgba(99, 102, 241, 0.45)',
              }}
            >
              {isAuthenticated ? 'Go to My Dashboard' : 'Get Started Free'} <ChevronRight size={18} />
            </Link>

            {!isAuthenticated && (
              <Link
                to="/login"
                className="btn btn-secondary"
                style={{
                  padding: '0.95rem 2.2rem',
                  fontSize: '1.05rem',
                  borderRadius: '12px',
                }}
              >
                Sign In to Account
              </Link>
            )}
          </div>
        </div>

        {/* Hero Visual Image Showcase with Graphical Overlays */}
        <div style={{ position: 'relative', maxWidth: '1100px', margin: '0 auto', zIndex: 1 }}>
          <div style={{
            position: 'relative',
            borderRadius: '24px',
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 40px rgba(99, 102, 241, 0.25)',
            background: 'var(--bg-secondary)',
          }}>
            <img
              src="/hero-vehicle.jpg"
              alt="Intelligent Vehicle Maintenance Telemetry and Diagnostics"
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                transform: 'scale(1.01)',
                transition: 'transform 0.5s ease',
              }}
            />

            {/* Glowing top neon border */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '2px',
              background: 'linear-gradient(90deg, transparent 0%, #6366f1 30%, #06b6d4 70%, transparent 100%)',
            }} />


            {/* Floating Telemetry Chip 2 - Bottom Right */}
            <div style={{
              position: 'absolute',
              bottom: '20px',
              right: '20px',
              background: 'rgba(15, 23, 42, 0.85)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(244, 63, 94, 0.35)',
              borderRadius: '12px',
              padding: '0.75rem 1.15rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
            }}>
              <div style={{
                background: 'rgba(244, 63, 94, 0.2)',
                color: '#fb7185',
                padding: '0.4rem',
                borderRadius: '8px',
                display: 'flex',
              }}>
                <Bell size={18} />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#fb7185', fontWeight: 600 }}>
                  Predictive Alert
                </div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc' }}>
                  Oil & Filter Due in 340 km
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Metrics Counter Bar */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1.5rem',
          maxWidth: '1100px',
          margin: '3rem auto 0',
          padding: '1.75rem 2rem',
          background: '#FFFFFF',
          border: '1px solid var(--border-color, #E2EBE8)',
          borderRadius: '18px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Outfit', color: 'var(--color-primary-emerald, #0D9488)' }}>
              99.4%
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 500 }}>Breakdown Prevention Rate</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Outfit', color: 'var(--color-deep-teal, #063B3B)' }}>
              10,000+
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 500 }}>Km Logged & Tracked</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Outfit', color: '#16A36A' }}>
              100%
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 500 }}>Verified Service Workshops</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Outfit', color: '#D97706' }}>
              18% GST
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px', fontWeight: 500 }}>Transparent Itemized Invoices</div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Section - The 3 Pillars */}
      <section className="container" style={{ padding: '5rem 1.5rem 6rem' }}>
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 3.5rem' }}>
          <h2 style={{ fontSize: '2.25rem', marginBottom: '0.75rem' }}>Platform Features Designed for You</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
            Everything you need to maintain peak vehicle performance and save on unexpected garage costs
          </p>
        </div>

        <div className="grid-cols-3" style={{ gap: '2rem' }}>
          {/* Card 1: Smart Recommendations */}
          <div className="glass-card fade-in" style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '2rem',
            border: '1px solid rgba(6, 182, 212, 0.25)',
            position: 'relative',
            overflow: 'hidden',
          }}>
            {/* Top decorative gradient glow */}
            <div style={{
              position: 'absolute',
              top: '-30px',
              right: '-30px',
              width: '100px',
              height: '100px',
              background: 'radial-gradient(circle, rgba(6, 182, 212, 0.25) 0%, transparent 70%)',
              pointerEvents: 'none',
            }} />

            <div>
              <div style={{
                background: 'rgba(6, 182, 212, 0.15)',
                color: 'var(--accent-cyan)',
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.5rem',
                border: '1px solid rgba(6, 182, 212, 0.3)',
              }}>
                <Bell size={26} />
              </div>

              <span className="badge badge-info" style={{ fontSize: '0.7rem', marginBottom: '0.75rem' }}>
                Predictive AI Engine
              </span>

              <h3 style={{ fontSize: '1.4rem', marginBottom: '0.75rem' }}>Smart Recommendations</h3>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
                Our engine tracks vehicle mileage and service history against manufacturer rules to warn you before critical parts fail.
              </p>
            </div>

            {/* Graphical Element Widget: Simulated Live Alert */}
            <div style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '1.15rem',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>Honda City • MH02AB</span>
                <span className="badge badge-warning" style={{ fontSize: '0.68rem', fontWeight: 700 }}>Due Soon</span>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#0D9488', fontWeight: 700 }}>
                Engine Oil & Filter Change
              </div>
              <div style={{ marginTop: '0.6rem', background: '#E2E8F0', height: '7px', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ background: 'linear-gradient(90deg, #10B981, #F59E0B)', width: '85%', height: '100%', borderRadius: '4px' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748B', marginTop: '0.45rem', fontWeight: 500 }}>
                <span>4,660 km driven</span>
                <span style={{ fontWeight: 600, color: '#0F172A' }}>Due at 5,000 km</span>
              </div>
            </div>
          </div>

          {/* Card 2: Verified Booking */}
          <div className="glass-card fade-in" style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '2rem',
            border: '1px solid rgba(99, 102, 241, 0.25)',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute',
              top: '-30px',
              right: '-30px',
              width: '100px',
              height: '100px',
              background: 'radial-gradient(circle, rgba(99, 102, 241, 0.25) 0%, transparent 70%)',
              pointerEvents: 'none',
            }} />

            <div>
              <div style={{
                background: 'rgba(99, 102, 241, 0.15)',
                color: 'var(--primary)',
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.5rem',
                border: '1px solid rgba(99, 102, 241, 0.3)',
              }}>
                <Calendar size={26} />
              </div>

              <span className="badge badge-info" style={{ fontSize: '0.7rem', marginBottom: '0.75rem', background: 'rgba(99, 102, 241, 0.15)', color: '#a5b4fc', borderColor: 'rgba(99, 102, 241, 0.3)' }}>
                Certified Workshops
              </span>

              <h3 style={{ fontSize: '1.4rem', marginBottom: '0.75rem' }}>Verified Booking</h3>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
                Book slots at admin-verified local service centers with upfront pricing, time slot reservation, and real-time status tracking.
              </p>
            </div>

            {/* Graphical Element Widget: Simulated Booking Confirmation */}
            <div style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '1.15rem',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <MapPin size={15} style={{ color: '#0D9488' }} />
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0F172A' }}>Apex Auto Care Hub</span>
                <span className="badge badge-success" style={{ fontSize: '0.65rem', marginLeft: 'auto', fontWeight: 700 }}>
                  <Check size={11} /> Verified
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.85rem', fontSize: '0.8rem', color: '#64748B', marginBottom: '0.6rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Calendar size={13} style={{ color: '#0D9488' }} /> Tomorrow
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={13} style={{ color: '#0D9488' }} /> 10:00 AM Slot
                </span>
              </div>
              <div style={{
                background: '#ECFDF5',
                border: '1px solid #A7F3D0',
                borderRadius: '8px',
                padding: '0.45rem 0.75rem',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: '#065F46',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}>
                <CheckCircle2 size={14} style={{ color: '#059669' }} /> Instant Booking Confirmation
              </div>
            </div>
          </div>

          {/* Card 3: Digital Invoices & History */}
          <div className="glass-card fade-in" style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '2rem',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{
              position: 'absolute',
              top: '-30px',
              right: '-30px',
              width: '100px',
              height: '100px',
              background: 'radial-gradient(circle, rgba(16, 185, 129, 0.25) 0%, transparent 70%)',
              pointerEvents: 'none',
            }} />

            <div>
              <div style={{
                background: 'rgba(16, 185, 129, 0.15)',
                color: 'var(--accent-green)',
                width: '54px',
                height: '54px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.5rem',
                border: '1px solid rgba(16, 185, 129, 0.3)',
              }}>
                <Shield size={26} />
              </div>

              <span className="badge badge-success" style={{ fontSize: '0.7rem', marginBottom: '0.75rem' }}>
                Digital Logbook & GST
              </span>

              <h3 style={{ fontSize: '1.4rem', marginBottom: '0.75rem' }}>Digital Invoices & History</h3>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
                Full digital maintenance logbook that enhances your vehicle resale value. Pay invoices online and track every rupee spent.
              </p>
            </div>

            {/* Graphical Element Widget: Simulated Invoice */}
            <div style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '14px',
              padding: '1.15rem',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>Invoice #INV-2041</span>
                <span className="badge badge-success" style={{ fontSize: '0.65rem', fontWeight: 700 }}>Paid Online</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#64748B', display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span>Labor + Synthetic Oil + Filter</span>
                <span style={{ fontWeight: 600, color: '#0F172A' }}>₹2,450.00</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94A3B8', display: 'flex', justifyContent: 'space-between' }}>
                <span>GST (18%)</span>
                <span style={{ fontWeight: 500, color: '#64748B' }}>₹441.00</span>
              </div>
              <div style={{
                marginTop: '0.6rem',
                paddingTop: '0.6rem',
                borderTop: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.88rem',
                fontWeight: 700,
                color: '#0F172A',
              }}>
                <span>Total Settled</span>
                <span style={{ color: '#059669', fontSize: '1rem', fontWeight: 800 }}>₹2,891.00</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workshop Registration Banner */}
      <section className="container" style={{ paddingBottom: '6rem' }}>
        <div style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '4rem 2.5rem',
          textAlign: 'center',
          background: 'linear-gradient(135deg, #063B3B 0%, #0A4D4D 45%, #0D9488 100%)',
          borderRadius: '24px',
          boxShadow: '0 20px 50px -10px rgba(6, 59, 59, 0.35)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
        }}>
          {/* Ambient decorative light orbs */}
          <div style={{
            position: 'absolute',
            top: '-50px',
            right: '-50px',
            width: '240px',
            height: '240px',
            background: 'radial-gradient(circle, rgba(209, 250, 229, 0.25) 0%, transparent 70%)',
            pointerEvents: 'none',
          }} />
          <div style={{
            position: 'absolute',
            bottom: '-50px',
            left: '-50px',
            width: '240px',
            height: '240px',
            background: 'radial-gradient(circle, rgba(13, 148, 136, 0.35) 0%, transparent 70%)',
            pointerEvents: 'none',
          }} />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '780px', margin: '0 auto' }}>
            {/* Pill Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.45rem 1.15rem',
              borderRadius: '9999px',
              background: 'rgba(255, 255, 255, 0.14)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#D1FAE5',
              fontSize: '0.8rem',
              fontWeight: 700,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              marginBottom: '1.25rem',
              backdropFilter: 'blur(8px)',
            }}>
              <Wrench size={15} />
              <span>For Garages & Auto Workshops</span>
            </div>

            {/* High-Contrast Crisp White Title */}
            <h2 style={{
              fontSize: 'clamp(1.85rem, 3.8vw, 2.5rem)',
              fontWeight: 800,
              color: '#FFFFFF',
              lineHeight: 1.2,
              letterSpacing: '-0.025em',
              marginBottom: '1rem',
            }}>
              Are You an Auto Repair Shop or Service Center?
            </h2>

            {/* High-Contrast Clear Subtitle */}
            <p style={{
              color: 'rgba(244, 248, 247, 0.95)',
              maxWidth: '640px',
              margin: '0 auto 1.75rem',
              fontSize: '1.1rem',
              lineHeight: '1.65',
            }}>
              Join our authorized workshop network to manage incoming appointments, digital job cards, and transparent invoicing for vehicle owners in your city.
            </p>

            {/* Benefit Chips */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
              marginBottom: '2.25rem',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.45rem 1rem',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.12)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#FFFFFF',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}>
                <CheckCircle2 size={15} style={{ color: '#6EE7B7' }} />
                <span>Direct Customer Bookings</span>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.45rem 1rem',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.12)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#FFFFFF',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}>
                <CheckCircle2 size={15} style={{ color: '#6EE7B7' }} />
                <span>Digital Job Cards & Billing</span>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.45rem 1rem',
                borderRadius: '9999px',
                background: 'rgba(255, 255, 255, 0.12)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                color: '#FFFFFF',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}>
                <CheckCircle2 size={15} style={{ color: '#6EE7B7' }} />
                <span>Zero Platform Onboarding Fee</span>
              </div>
            </div>

            {/* High-Converting White Action Button */}
            <Link
              to="/register/service-center"
              className="btn"
              style={{
                padding: '0.95rem 2.4rem',
                fontSize: '1.02rem',
                fontWeight: 700,
                background: '#FFFFFF',
                color: '#063B3B',
                borderRadius: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.6rem',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.18)',
                border: 'none',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 14px 30px rgba(0, 0, 0, 0.25)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.18)';
              }}
            >
              <span>Register Your Workshop Today</span>
              <ChevronRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
