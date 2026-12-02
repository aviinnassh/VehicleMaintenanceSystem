import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import apiClient from '../../api/apiClient';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  AlertCircle,
  Car,
  XCircle,
  Building,
  Phone,
  Search,
  Check,
  ChevronDown,
  ChevronUp,
  Wrench,
  CalendarCheck,
  Zap,
} from 'lucide-react';

/* ─── Design tokens ──────────────────────────────── */
const C = {
  bg: '#070D12',
  surface: '#0A121A',
  card: '#0D1B26',
  cardHover: '#112232',
  neon: '#00F5A0',
  neonDim: 'rgba(0,245,160,0.12)',
  neonBorder: 'rgba(0,245,160,0.28)',
  neonGlow: 'rgba(0,245,160,0.35)',
  muted: '#8E9EAA',
  text: '#E8F4F0',
  textDim: '#6B8A98',
  red: '#EF4444',
  redDim: 'rgba(239,68,68,0.15)',
  amber: '#F59E0B',
  amberDim: 'rgba(245,158,11,0.15)',
  blue: '#38BDF8',
  blueDim: 'rgba(56,189,248,0.15)',
  border: 'rgba(0,245,160,0.14)',
  inputBg: 'rgba(0,245,160,0.04)',
};

/* ─── Shared input style ─────────────────────────── */
const inputStyle = (hasError) => ({
  width: '100%',
  padding: '0.65rem 0.9rem',
  background: C.inputBg,
  border: `1px solid ${hasError ? C.red : C.neonBorder}`,
  borderRadius: '10px',
  color: C.text,
  fontSize: '0.88rem',
  outline: 'none',
  fontFamily: "'Inter', sans-serif",
  boxSizing: 'border-box',
  colorScheme: 'dark',
});

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 600,
  color: C.muted,
  marginBottom: '6px',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const fgStyle = { marginBottom: '1.1rem' };

const statusColors = {
  COMPLETED: { bg: 'rgba(0,245,160,0.12)', color: '#00F5A0', border: 'rgba(0,245,160,0.3)' },
  PENDING: { bg: 'rgba(245,158,11,0.12)', color: '#F59E0B', border: 'rgba(245,158,11,0.3)' },
  ACCEPTED: { bg: 'rgba(56,189,248,0.12)', color: '#38BDF8', border: 'rgba(56,189,248,0.3)' },
  CANCELLED: { bg: 'rgba(239,68,68,0.12)', color: '#EF4444', border: 'rgba(239,68,68,0.3)' },
};

const BookServicePage = () => {
  const [searchParams] = useSearchParams();
  const prefillVehicleId = searchParams.get('vehicle_id') || '';
  const prefillServiceType = searchParams.get('service_type') || '';
  const prefillCenterId = searchParams.get('service_center_id') || searchParams.get('center') || '';

  const [vehicles, setVehicles] = useState([]);
  const [serviceCenters, setServiceCenters] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [centerSearch, setCenterSearch] = useState('');
  const [showCenterCards, setShowCenterCards] = useState(false);

  const [formData, setFormData] = useState({
    vehicle: prefillVehicleId,
    service_center: prefillCenterId,
    service_type: prefillServiceType || 'Engine Oil & Filter Change',
    booking_date: '',
    preferred_time: '10:00',
    customer_notes: '',
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [vRes, scRes, bRes] = await Promise.all([
        apiClient.get('/vehicles/'),
        apiClient.get('/service-centers/'),
        apiClient.get('/bookings/'),
      ]);
      setVehicles(vRes.data);
      setServiceCenters(scRes.data);
      setBookings(bRes.data);
      if (vRes.data.length > 0 && !formData.vehicle) {
        const mv = prefillVehicleId && vRes.data.some(v => String(v.id) === String(prefillVehicleId))
          ? prefillVehicleId : vRes.data[0].id;
        setFormData(p => ({ ...p, vehicle: mv }));
      }
      if (scRes.data.length > 0 && !formData.service_center) {
        const ms = prefillCenterId && scRes.data.some(sc => String(sc.id) === String(prefillCenterId))
          ? prefillCenterId : scRes.data[0].id;
        setFormData(p => ({ ...p, service_center: ms }));
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (prefillCenterId && serviceCenters.length > 0) {
      if (serviceCenters.some(sc => String(sc.id) === String(prefillCenterId)))
        setFormData(p => ({ ...p, service_center: prefillCenterId }));
    }
  }, [prefillCenterId, serviceCenters]);

  const selectedCenter = serviceCenters.find(sc => String(sc.id) === String(formData.service_center));
  const filteredCenters = serviceCenters.filter(sc => {
    if (!centerSearch.trim()) return true;
    const t = centerSearch.toLowerCase();
    return sc.name?.toLowerCase().includes(t) || sc.city?.toLowerCase().includes(t) ||
      sc.address?.toLowerCase().includes(t) || sc.services_offered?.toLowerCase().includes(t);
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setMessage(''); setFieldErrors({}); setSubmitting(true);
    try {
      await apiClient.post('/bookings/', formData);
      setMessage('Your service appointment has been booked successfully!');
      setFormData({
        vehicle: vehicles[0]?.id || '', service_center: serviceCenters[0]?.id || '',
        service_type: 'Engine Oil & Filter Change', booking_date: '',
        preferred_time: '10:00', customer_notes: '',
      });
      loadData();
    } catch (err) {
      if (err.response?.data) {
        const ed = err.response.data;
        const me = {}; let bm = '';
        if (typeof ed === 'object' && !Array.isArray(ed)) {
          for (const [k, v] of Object.entries(ed)) {
            const msg = Array.isArray(v) ? v[0] : (typeof v === 'string' ? v : '');
            if (k === 'detail' || k === 'non_field_errors') bm = msg; else me[k] = msg;
          }
        } else if (typeof ed === 'string') bm = ed;
        setFieldErrors(me);
        setError(bm || (Object.keys(me).length > 0 ? 'Please review the highlighted fields.' : 'Failed to book appointment.'));
      } else setError('Failed to book appointment. Please verify date and time.');
    } finally { setSubmitting(false); }
  };

  const handleCancelBooking = async (id) => {
    if (!window.confirm('Cancel this service appointment?')) return;
    try {
      await apiClient.post(`/bookings/${id}/status/`, { status: 'CANCELLED' });
      loadData();
    } catch { alert('Could not cancel booking.'); }
  };

  const setField = (key, val) => {
    setFormData(p => ({ ...p, [key]: val }));
    if (fieldErrors[key]) setFieldErrors(p => ({ ...p, [key]: '' }));
  };

  if (loading) {
    return (
      <div style={{ background: C.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spin" style={{ width: '40px', height: '40px', border: `3px solid ${C.border}`, borderTopColor: C.neon, borderRadius: '50%', margin: '0 auto' }} />
          <p style={{ color: C.muted, marginTop: '1rem', fontSize: '0.9rem' }}>Loading booking service…</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: C.bg, minHeight: 'calc(100vh - 68px)', fontFamily: "'Inter', sans-serif" }}>

      {/* ── HERO ─────────────────────────────────────── */}
      <div style={{
        position: 'relative', overflow: 'hidden',
        background: `linear-gradient(135deg, ${C.surface} 0%, #071822 60%, #040C10 100%)`,
        borderBottom: `1px solid ${C.neonBorder}`,
        padding: '2.5rem 2rem 2rem',
      }}>
        <div style={{ position: 'absolute', top: '-60px', right: '6%', width: '320px', height: '320px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,245,160,0.07) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: '1200px', margin: '0 auto', position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div>
              <h1 style={{ fontFamily: "'Outfit',sans-serif", fontSize: '1.9rem', fontWeight: 800, color: '#fff', margin: 0, lineHeight: 1.1 }}>
                Book Service <span style={{ color: C.neon }}>&amp; Maintenance</span>
              </h1>
              <p style={{ color: C.muted, fontSize: '0.85rem', margin: '6px 0 0' }}>
                Schedule appointments with verified service workshops
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── BODY ─────────────────────────────────────── */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem 4rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.75rem', alignItems: 'flex-start' }}>

        {/* ── LEFT: Booking Form ───────────────────── */}
        <div style={{ background: C.card, borderRadius: '20px', border: `1px solid ${C.border}`, padding: '2rem', boxShadow: `0 0 40px rgba(0,0,0,0.3)` }}>
          <h2 style={{ fontFamily: "'Outfit',sans-serif", fontSize: '1.25rem', fontWeight: 700, color: '#fff', margin: '0 0 1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ color: C.neon }}><CalendarCheck size={20} /></span> Schedule Appointment
          </h2>

          {/* Success / Error banners */}
          {message && (
            <div style={{ background: 'rgba(0,245,160,0.1)', border: `1px solid rgba(0,245,160,0.3)`, borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px', color: C.neon, fontSize: '0.86rem' }}>
              <CheckCircle size={17} /> {message}
            </div>
          )}
          {error && (
            <div style={{ background: C.redDim, border: `1px solid rgba(239,68,68,0.3)`, borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px', color: C.red, fontSize: '0.86rem' }}>
              <AlertCircle size={17} /> {error}
            </div>
          )}

          {vehicles.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: C.neonDim, border: `1px solid ${C.neonBorder}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: C.neon, marginBottom: '1rem' }}>
                <Car size={28} />
              </div>
              <p style={{ color: C.muted, marginBottom: '1.25rem', fontSize: '0.88rem' }}>
                You haven't added any vehicles yet.<br />Register your car or bike first!
              </p>
              <Link to="/vehicles" style={{ background: 'linear-gradient(135deg,#00F5A0,#00C97A)', color: '#070D12', borderRadius: '10px', padding: '0.6rem 1.25rem', fontWeight: 700, fontSize: '0.84rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Car size={15} /> Add Vehicle First
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>

              {/* Vehicle */}
              <div style={fgStyle}>
                <label style={labelStyle}>Select Vehicle</label>
                <select style={inputStyle(fieldErrors.vehicle)} value={formData.vehicle} onChange={e => setField('vehicle', e.target.value)} required>
                  {vehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.make} {v.model} ({v.registration_number}) — {v.current_mileage} km</option>
                  ))}
                </select>
                {fieldErrors.vehicle && <p style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={12} />{fieldErrors.vehicle}</p>}

                {/* Vehicle photo preview */}
                {(() => {
                  const sv = vehicles.find(v => String(v.id) === String(formData.vehicle));
                  if (!sv || (!sv.photo_url && !sv.photo)) return null;
                  return (
                    <div style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: '10px', padding: '0.5rem 0.75rem', background: C.neonDim, border: `1px solid ${C.neonBorder}`, borderRadius: '8px' }}>
                      <img src={sv.photo_url || sv.photo} alt={`${sv.make} ${sv.model}`} style={{ width: '38px', height: '38px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
                      <span style={{ fontSize: '0.8rem', color: C.muted }}><strong style={{ color: C.text }}>{sv.make} {sv.model}</strong> • {sv.registration_number}</span>
                    </div>
                  );
                })()}
              </div>

              {/* Workshop */}
              <div style={fgStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ ...labelStyle, marginBottom: 0 }}>Select Workshop</label>
                  <button type="button" onClick={() => setShowCenterCards(!showCenterCards)}
                    style={{ background: 'none', border: 'none', color: C.neon, fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {showCenterCards ? <><ChevronUp size={13} />Hide Cards</> : <><ChevronDown size={13} />Browse ({serviceCenters.length})</>}
                  </button>
                </div>
                <select style={inputStyle(fieldErrors.service_center)} value={formData.service_center} onChange={e => setField('service_center', e.target.value)} required>
                  <option value="">— Choose a Workshop —</option>
                  {serviceCenters.map(sc => <option key={sc.id} value={sc.id}>{sc.name} ({sc.city})</option>)}
                </select>
                {fieldErrors.service_center && <p style={{ color: C.red, fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={12} />{fieldErrors.service_center}</p>}

                {/* Selected workshop card */}
                {selectedCenter && (
                  <div style={{ marginTop: '0.65rem', padding: '0.75rem 0.9rem', background: C.neonDim, border: `1px solid ${C.neonBorder}`, borderRadius: '10px', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <div style={{ width: '46px', height: '46px', borderRadius: '8px', overflow: 'hidden', background: C.card, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${C.border}` }}>
                      {selectedCenter.profile_photo_url || selectedCenter.profile_photo
                        ? <img src={selectedCenter.profile_photo_url || selectedCenter.profile_photo} alt={selectedCenter.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <Building size={22} style={{ color: C.neon }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fff' }}>{selectedCenter.name}</span>
                        <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '2px 7px', borderRadius: '6px', background: 'rgba(0,245,160,0.15)', color: C.neon }}>Selected</span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: C.muted, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                        <MapPin size={11} style={{ color: C.neon }} />{selectedCenter.city} • {selectedCenter.address}
                      </div>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.73rem', color: C.textDim, marginTop: '2px' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={10} style={{ color: C.amber }} />{selectedCenter.opening_time?.slice(0, 5) || '09:00'} – {selectedCenter.closing_time?.slice(0, 5) || '18:00'}</span>
                        {selectedCenter.phone && <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Phone size={10} style={{ color: C.neon }} />{selectedCenter.phone}</span>}
                      </div>
                    </div>
                  </div>
                )}

                {/* Expandable cards */}
                {showCenterCards && (
                  <div style={{ marginTop: '0.65rem', padding: '0.85rem', background: C.surface, border: `1px solid ${C.border}`, borderRadius: '10px' }}>
                    <div style={{ position: 'relative', marginBottom: '0.65rem' }}>
                      <input type="text" placeholder="Search workshop, city..." value={centerSearch} onChange={e => setCenterSearch(e.target.value)} style={{ ...inputStyle(false), paddingLeft: '2.2rem' }} />
                      <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: C.textDim }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '220px', overflowY: 'auto' }}>
                      {filteredCenters.length === 0
                        ? <p style={{ textAlign: 'center', color: C.muted, fontSize: '0.82rem', padding: '0.75rem' }}>No workshops match "{centerSearch}"</p>
                        : filteredCenters.map(sc => {
                          const sel = String(formData.service_center) === String(sc.id);
                          return (
                            <div key={sc.id} onClick={() => { setField('service_center', sc.id); }} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.6rem 0.75rem', borderRadius: '8px', background: sel ? C.neonDim : C.card, border: sel ? `1px solid ${C.neonBorder}` : `1px solid ${C.border}`, cursor: 'pointer', transition: 'all 0.15s' }}>
                              <div style={{ width: '38px', height: '38px', borderRadius: '6px', overflow: 'hidden', background: C.surface, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {sc.profile_photo_url || sc.profile_photo
                                  ? <img src={sc.profile_photo_url || sc.profile_photo} alt={sc.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  : <Building size={18} style={{ color: C.neon }} />}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <span style={{ fontWeight: 600, fontSize: '0.84rem', color: sel ? C.neon : C.text }}>{sc.name}</span>
                                  {sel && <span style={{ fontSize: '0.7rem', fontWeight: 700, color: C.neon, display: 'flex', alignItems: 'center', gap: '3px' }}><Check size={12} />Active</span>}
                                </div>
                                <div style={{ fontSize: '0.74rem', color: C.textDim, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sc.city} • {sc.address}</div>
                              </div>
                            </div>
                          );
                        })
                      }
                    </div>
                  </div>
                )}
              </div>

              {/* Service Type */}
              <div style={fgStyle}>
                <label style={labelStyle}>Service Type Required</label>
                <select style={inputStyle(fieldErrors.service_type)} value={formData.service_type} onChange={e => setField('service_type', e.target.value)} required>
                  {['Engine Oil & Filter Change', 'Tire Rotation & Wheel Alignment', 'Brake Pads & Disc Inspection', 'Air & Cabin Filter Replacement', 'Battery Health & Terminal Check', 'Transmission & Coolant Flush', 'Comprehensive General Inspection', 'Other Custom Repairs'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Date + Time side by side */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.1rem' }}>
                <div>
                  <label style={labelStyle}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Calendar size={12} style={{ color: C.neon }} /> Preferred Date
                    </span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={formData.booking_date}
                      onChange={e => setField('booking_date', e.target.value)}
                      style={{
                        ...inputStyle(fieldErrors.booking_date),
                        cursor: 'pointer',
                      }}
                    />
                  </div>
                  {fieldErrors.booking_date && <p style={{ color: C.red, fontSize: '0.73rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={11} />{fieldErrors.booking_date}</p>}
                </div>

                <div>
                  <label style={labelStyle}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Clock size={12} style={{ color: C.neon }} /> Preferred Time
                    </span>
                  </label>
                  <input
                    type="time"
                    required
                    value={formData.preferred_time}
                    onChange={e => setField('preferred_time', e.target.value)}
                    style={inputStyle(fieldErrors.preferred_time)}
                  />
                  {fieldErrors.preferred_time && <p style={{ color: C.red, fontSize: '0.73rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={11} />{fieldErrors.preferred_time}</p>}
                </div>
              </div>

              {/* Notes */}
              <div style={fgStyle}>
                <label style={labelStyle}>Additional Notes / Symptoms (Optional)</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Squeaking noise when braking at low speed..."
                  value={formData.customer_notes}
                  onChange={e => setFormData(p => ({ ...p, customer_notes: e.target.value }))}
                  style={{ ...inputStyle(false), resize: 'vertical', minHeight: '80px' }}
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting}
                style={{
                  width: '100%', padding: '0.9rem', marginTop: '0.25rem',
                  background: submitting ? 'rgba(0,245,160,0.3)' : 'linear-gradient(135deg,#00F5A0,#00C97A)',
                  border: 'none', borderRadius: '12px', color: '#070D12',
                  fontFamily: "'Outfit',sans-serif", fontSize: '1rem', fontWeight: 800,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  boxShadow: submitting ? 'none' : `0 0 20px ${C.neonGlow}`,
                  transition: 'all 0.2s',
                }}
              >
                {submitting ? (
                  <><div className="spin" style={{ width: '18px', height: '18px', border: '2px solid rgba(7,13,18,0.3)', borderTopColor: '#070D12', borderRadius: '50%' }} /> Confirming…</>
                ) : (
                  <><Zap size={18} /> Confirm Service Appointment</>
                )}
              </button>
            </form>
          )}
        </div>

        {/* ── RIGHT: Appointment History ──────────── */}
        <div>
          <h2 style={{ fontFamily: "'Outfit',sans-serif", fontSize: '1.25rem', fontWeight: 700, color: '#fff', margin: '0 0 1.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ color: C.neon }}><CalendarCheck size={20} /></span> Appointment History
          </h2>

          {bookings.length === 0 ? (
            <div style={{ background: C.card, borderRadius: '18px', border: `1px solid ${C.border}`, padding: '3.5rem 1.5rem', textAlign: 'center' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: C.neonDim, border: `1px solid ${C.neonBorder}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: C.neon, marginBottom: '1rem' }}>
                <Calendar size={28} />
              </div>
              <p style={{ color: C.muted, fontSize: '0.88rem' }}>No appointments scheduled yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {bookings.map(b => {
                const sc = statusColors[b.status] || statusColors.PENDING;
                return (
                  <div key={b.id} style={{ background: C.card, borderRadius: '16px', border: `1px solid ${C.border}`, padding: '1.1rem 1.25rem', transition: 'all 0.2s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = C.neonBorder; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = 'translateY(0)'; }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                      <div>
                        <h4 style={{ fontFamily: "'Outfit',sans-serif", fontSize: '0.97rem', fontWeight: 700, color: '#fff', margin: 0 }}>{b.service_type}</h4>
                        <p style={{ fontSize: '0.78rem', color: C.muted, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '3px' }}>
                          <MapPin size={12} style={{ color: C.neon }} />{b.service_center_details?.name} ({b.service_center_details?.city})
                        </p>
                      </div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '3px 10px', borderRadius: '8px', background: sc.bg, color: sc.color, border: `1px solid ${sc.border}`, textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0 }}>
                        {b.status}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '1.25rem', fontSize: '0.78rem', color: C.textDim, margin: '0.6rem 0' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={12} style={{ color: C.neon }} />{b.booking_date}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={12} style={{ color: C.amber }} />{b.preferred_time}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Car size={12} style={{ color: C.blue }} />{b.vehicle_details?.registration_number}</span>
                    </div>

                    {b.rejection_reason && (
                      <div style={{ fontSize: '0.78rem', color: C.red, background: C.redDim, border: `1px solid rgba(239,68,68,0.2)`, padding: '0.5rem 0.75rem', borderRadius: '7px', marginBottom: '0.5rem' }}>
                        Reason: {b.rejection_reason}
                      </div>
                    )}

                    {(b.status === 'PENDING' || b.status === 'ACCEPTED') && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                        <button type="button" onClick={() => handleCancelBooking(b.id)}
                          style={{ background: C.redDim, border: `1px solid rgba(239,68,68,0.3)`, color: C.red, borderRadius: '8px', padding: '0.4rem 0.9rem', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <XCircle size={13} /> Cancel Appointment
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Spin + dark date/time picker override */}
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { animation: spin 0.9s linear infinite; }
        input[type="date"]::-webkit-calendar-picker-indicator,
        input[type="time"]::-webkit-calendar-picker-indicator {
          filter: invert(1) sepia(1) saturate(5) hue-rotate(100deg);
          cursor: pointer;
          opacity: 0.7;
        }
        input[type="date"]::-webkit-calendar-picker-indicator:hover,
        input[type="time"]::-webkit-calendar-picker-indicator:hover {
          opacity: 1;
        }
      `}</style>
    </div>
  );
};

export default BookServicePage;
