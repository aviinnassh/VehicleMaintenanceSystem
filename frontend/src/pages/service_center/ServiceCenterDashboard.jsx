import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import {
  Wrench,
  CheckCircle,
  Clock,
  AlertTriangle,
  FileText,
  Check,
  X,
  Plus,
  Camera,
  Building,
  Settings,
  MapPin,
  Upload,
  AlertCircle,
  Phone,
  ClipboardCheck,
  Zap,
} from 'lucide-react';

/* ─── Design Tokens ──────────────────────────────────────── */
const C = {
  bg: '#070D12',
  surface: '#0A121A',
  card: '#0D1B26',
  cardHover: '#112232',
  neon: '#00F5A0',
  neonDim: 'rgba(0, 245, 160, 0.12)',
  neonBorder: 'rgba(0, 245, 160, 0.28)',
  neonGlow: 'rgba(0, 245, 160, 0.35)',
  muted: '#8E9EAA',
  text: '#E8F4F0',
  textDim: '#6B8A98',
  red: '#EF4444',
  redDim: 'rgba(239, 68, 68, 0.15)',
  amber: '#F59E0B',
  amberDim: 'rgba(245, 158, 11, 0.15)',
  blue: '#38BDF8',
  blueDim: 'rgba(56, 189, 248, 0.15)',
  border: 'rgba(0, 245, 160, 0.14)',
  inputBg: 'rgba(0, 245, 160, 0.04)',
};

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

const ServiceCenterDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const isJobQueueOnly = location.pathname.startsWith('/service-center/bookings');

  const [bookings, setBookings] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [profileData, setProfileData] = useState(null);
  const [photoError, setPhotoError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Workshop Profile modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    city: '',
    address: '',
    phone: '',
    email: '',
    description: '',
    services_offered: '',
    opening_time: '09:00:00',
    closing_time: '18:00:00',
    photoFile: null,
    photoPreview: null,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  // Invoice creation modal
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedBookingForInvoice, setSelectedBookingForInvoice] = useState(null);
  const [invoiceItems, setInvoiceItems] = useState([
    { item_type: 'LABOR', description: 'Labor Charges', quantity: 1, unit_price: '500.00' },
  ]);
  const [invoiceNotes, setInvoiceNotes] = useState('');

  // Service Record modal
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [selectedBookingForRecord, setSelectedBookingForRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [submittingRecord, setSubmittingRecord] = useState(false);
  const [recordData, setRecordData] = useState({
    mileage_at_service: '',
    completion_date: new Date().toISOString().split('T')[0],
    work_performed: '',
  });

  const loadData = async () => {
    try {
      const [bRes, iRes, pRes] = await Promise.all([
        apiClient.get('/bookings/'),
        apiClient.get('/invoices/'),
        apiClient.get('/service-centers/my-profile/').catch(() => ({ data: user?.service_center })),
      ]);
      setBookings(Array.isArray(bRes.data) ? bRes.data : []);
      setInvoices(Array.isArray(iRes.data) ? iRes.data : []);
      if (pRes?.data) {
        setProfileData(pRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenProfileModal = () => {
    const sc = profileData || user?.service_center;
    setProfileForm({
      name: sc?.name || '',
      city: sc?.city || '',
      address: sc?.address || '',
      phone: sc?.phone || '',
      email: sc?.email || user?.email || '',
      description: sc?.description || '',
      services_offered: sc?.services_offered || 'General Service, Oil Change, Brake Inspection, Wheel Alignment',
      opening_time: sc?.opening_time || '09:00:00',
      closing_time: sc?.closing_time || '18:00:00',
      photoFile: null,
      photoPreview: sc?.profile_photo_url || sc?.profile_photo || null,
    });
    setProfileError('');
    setProfileSuccessMsg('');
    setShowProfileModal(true);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setProfileError('Image file size must be under 5MB.');
        return;
      }
      setProfileForm((prev) => ({
        ...prev,
        photoFile: file,
        photoPreview: URL.createObjectURL(file),
      }));
      setProfileError('');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileError('');
    setProfileSuccessMsg('');

    try {
      const formData = new FormData();
      formData.append('name', profileForm.name.trim());
      formData.append('city', profileForm.city.trim());
      formData.append('address', profileForm.address.trim());
      formData.append('phone', profileForm.phone.trim());
      formData.append('email', profileForm.email.trim());
      formData.append('description', profileForm.description.trim());
      formData.append('services_offered', profileForm.services_offered.trim());
      formData.append('opening_time', profileForm.opening_time);
      formData.append('closing_time', profileForm.closing_time);

      if (profileForm.photoFile) {
        formData.append('profile_photo', profileForm.photoFile);
      }

      const res = await apiClient.patch('/service-centers/my-profile/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setProfileData(res.data);
      setProfileSuccessMsg('Workshop profile & photo updated successfully!');
      setTimeout(() => {
        setShowProfileModal(false);
        setProfileSuccessMsg('');
      }, 1000);
    } catch (err) {
      console.error('Error saving workshop profile:', err);
      const errData = err.response?.data;
      if (errData) {
        const firstKey = Object.keys(errData)[0];
        const val = errData[firstKey];
        setProfileError(`${firstKey}: ${Array.isArray(val) ? val[0] : val}`);
      } else {
        setProfileError('Failed to update workshop profile. Please verify your fields.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdateStatus = async (bookingId, newStatus, reason = '') => {
    try {
      await apiClient.post(`/bookings/${bookingId}/status/`, {
        status: newStatus,
        rejection_reason: reason,
      });
      loadData();
    } catch (err) {
      console.error(err);
      alert('Failed to update status.');
    }
  };

  const handleAddInvoiceItem = () => {
    setInvoiceItems([...invoiceItems, { item_type: 'PART', description: '', quantity: 1, unit_price: '0.00' }]);
  };

  const handleRemoveInvoiceItem = (index) => {
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const handleCreateInvoiceSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/invoices/', {
        booking_id: selectedBookingForInvoice.id,
        notes: invoiceNotes,
        items: invoiceItems,
      });
      setShowInvoiceModal(false);
      setSelectedBookingForInvoice(null);
      loadData();
      alert('Invoice created successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to generate invoice.');
    }
  };

  const handleLogRecordSubmit = async (e) => {
    e.preventDefault();
    setSubmittingRecord(true);
    try {
      await apiClient.post('/maintenance/records/', {
        booking: selectedBookingForRecord.id,
        vehicle: selectedBookingForRecord.vehicle,
        service_center: selectedBookingForRecord.service_center,
        service_type: selectedBookingForRecord.service_type,
        work_performed: recordData.work_performed,
        mileage_at_service: parseInt(recordData.mileage_at_service, 10),
        completion_date: recordData.completion_date,
      });

      try {
        await apiClient.post(`/bookings/${selectedBookingForRecord.id}/status/`, {
          status: 'COMPLETED',
        });
      } catch (statusErr) {
        console.warn('Booking status updated via service record:', statusErr);
      }

      setShowRecordModal(false);
      setSelectedBookingForRecord(null);
      await loadData();
      alert('Service record logged & completion email sent to customer!');
    } catch (err) {
      console.error(err);
      let errMsg = 'Failed to log service record.';
      if (err.response?.data) {
        if (typeof err.response.data === 'string') {
          errMsg = err.response.data;
        } else if (typeof err.response.data === 'object') {
          errMsg = Object.entries(err.response.data)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
            .join('\n');
        }
      }
      alert(errMsg);
    } finally {
      setSubmittingRecord(false);
    }
  };

  const isVerified = user?.service_center?.is_verified;
  const pendingJobs = bookings.filter((b) => b.status === 'PENDING').length;
  const activeJobs = bookings.filter((b) => b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS').length;
  const completedJobs = bookings.filter((b) => b.status === 'COMPLETED').length;
  const totalRevenue = invoices.filter((i) => i.is_paid).reduce((sum, i) => sum + parseFloat(i.total_amount || 0), 0);

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'PENDING') return b.status === 'PENDING';
    if (statusFilter === 'ACTIVE') return b.status === 'ACCEPTED' || b.status === 'IN_PROGRESS';
    if (statusFilter === 'COMPLETED') return b.status === 'COMPLETED';
    return true;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return { bg: 'rgba(0, 245, 160, 0.15)', color: C.neon, border: C.neonBorder };
      case 'PENDING':
        return { bg: C.amberDim, color: C.amber, border: 'rgba(245, 158, 11, 0.35)' };
      case 'ACCEPTED':
      case 'IN_PROGRESS':
        return { bg: C.blueDim, color: C.blue, border: 'rgba(56, 189, 248, 0.35)' };
      case 'CANCELLED':
      case 'REJECTED':
        return { bg: C.redDim, color: C.red, border: 'rgba(239, 68, 68, 0.35)' };
      default:
        return { bg: 'rgba(255, 255, 255, 0.08)', color: C.text, border: C.border };
    }
  };

  if (loading) {
    return (
      <div style={{ background: C.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spin" style={{ width: '40px', height: '40px', border: `3px solid ${C.border}`, borderTopColor: C.neon, borderRadius: '50%', margin: '0 auto' }} />
          <p style={{ color: C.muted, marginTop: '1rem', fontSize: '0.9rem' }}>Loading Workshop Hub…</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: C.bg, minHeight: 'calc(100vh - 68px)', fontFamily: "'Inter', sans-serif", padding: '1.5rem 1.5rem 4rem' }}>
      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>

        {/* Verification Alert Banner */}
        {!isVerified && !isJobQueueOnly && (
          <div style={{
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '14px',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: C.amber,
          }}>
            <AlertTriangle size={22} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
              <strong style={{ color: '#FCD34D' }}>Verification Pending:</strong> Your workshop is awaiting administrator verification. All workshop features remain operational, but your center will appear in customer listings once approved.
            </div>
          </div>
        )}

        {/* Job Queue Header (Displayed exclusively on Job Queue view) */}
        {isJobQueueOnly && (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.75rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div>
              <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.85rem', fontWeight: 800, color: C.neon, margin: 0, letterSpacing: '-0.02em' }}>
                Workshop Job Queue
              </h1>
            </div>
            <Link
              to="/service-center"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: C.neonDim,
                border: `1px solid ${C.neonBorder}`,
                color: C.neon,
                padding: '0.55rem 1rem',
                borderRadius: '10px',
                fontSize: '0.85rem',
                fontWeight: 600,
                textDecoration: 'none',
                transition: 'all 0.2s',
              }}
            >
              <Wrench size={15} /> Workshop Dashboard
            </Link>
          </div>
        )}

        {/* Full Workshop Dashboard Hero Profile Card & Metrics (Hidden on Job Queue view) */}
        {!isJobQueueOnly && (
          <>
            {/* Service Center Profile Overview Hero Card with Dark Cyber Theme */}
            <div style={{
              position: 'relative',
              borderRadius: '22px',
              overflow: 'hidden',
              border: `1.5px solid ${C.neonBorder}`,
              boxShadow: '0 12px 35px rgba(0, 0, 0, 0.45)',
              marginBottom: '1.75rem',
              background: C.surface,
            }}>
              {/* Workshop Studio Background Image Layer */}
              <div style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url('/workshop-hero-bg.jpg')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center right',
                zIndex: 0,
                filter: 'brightness(0.35) contrast(1.15)',
              }} />

              {/* Ambient Cyber Obsidian Gradient Overlay */}
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(90deg, rgba(7, 13, 18, 0.96) 0%, rgba(7, 13, 18, 0.88) 55%, rgba(7, 13, 18, 0.45) 100%)',
                zIndex: 1,
              }} />

              {/* Glowing Accent Radial */}
              <div style={{
                position: 'absolute',
                top: '-40px',
                right: '15%',
                width: '320px',
                height: '320px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(0, 245, 160, 0.08) 0%, transparent 70%)',
                zIndex: 1,
                pointerEvents: 'none',
              }} />

              {/* Hero Content Layer */}
              <div style={{
                position: 'relative',
                zIndex: 2,
                padding: '2rem 2.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1.5rem',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.4rem', flexWrap: 'wrap' }}>
                  {/* Workshop Profile Photo Frame */}
                  <div style={{ position: 'relative' }}>
                    {(!photoError && (profileData?.profile_photo_url || profileData?.profile_photo)) ? (
                      <img
                        src={profileData.profile_photo_url || profileData.profile_photo}
                        alt="Workshop profile"
                        onError={() => setPhotoError(true)}
                        style={{
                          width: '84px',
                          height: '84px',
                          borderRadius: '16px',
                          objectFit: 'cover',
                          border: `2px solid ${C.neon}`,
                          boxShadow: `0 0 20px ${C.neonGlow}`,
                          background: C.card,
                          display: 'block',
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '84px',
                        height: '84px',
                        borderRadius: '16px',
                        background: C.neonDim,
                        border: `1.5px dashed ${C.neon}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: C.neon,
                        boxShadow: `0 0 15px ${C.neonGlow}`,
                      }}>
                        <Building size={36} />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleOpenProfileModal}
                      title="Upload / Change Workshop Photo"
                      style={{
                        position: 'absolute',
                        bottom: '-4px',
                        right: '-4px',
                        background: 'linear-gradient(135deg, #00F5A0, #00C97A)',
                        color: '#070D12',
                        border: '2px solid #070D12',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
                        transition: 'transform 0.2s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.15)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                    >
                      <Camera size={13} />
                    </button>
                  </div>

                  {/* Workshop Details */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                      <h1 style={{
                        fontFamily: "'Outfit', sans-serif",
                        fontSize: '2.1rem',
                        fontWeight: 800,
                        margin: 0,
                        color: '#ffffff',
                        letterSpacing: '-0.02em',
                      }}>
                        {profileData?.name || user?.service_center?.name || 'AK Service'}
                      </h1>
                      <span style={{
                        background: isVerified ? C.neonDim : C.amberDim,
                        color: isVerified ? C.neon : C.amber,
                        border: `1px solid ${isVerified ? C.neonBorder : 'rgba(245, 158, 11, 0.35)'}`,
                        padding: '0.28rem 0.75rem',
                        borderRadius: '9999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}>
                        {isVerified ? (
                          <>
                            <Check size={13} /> VERIFIED CENTER
                          </>
                        ) : (
                          'PENDING VERIFICATION'
                        )}
                      </span>
                    </div>

                    {/* Location */}
                    <p style={{
                      color: C.muted,
                      fontWeight: 500,
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      margin: '0 0 0.65rem 0',
                    }}>
                      <MapPin size={15} style={{ color: C.neon }} />
                      <span>{profileData?.city || user?.service_center?.city || 'Vadakara'} • {profileData?.address || user?.service_center?.address || 'Edacheri, Vadakara'}</span>
                    </p>

                    {/* Hours & Phone Chips */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                      fontSize: '0.82rem',
                    }}>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        background: 'rgba(13, 27, 38, 0.85)',
                        border: `1px solid ${C.border}`,
                        padding: '0.35rem 0.8rem',
                        borderRadius: '8px',
                        color: C.muted,
                      }}>
                        <Clock size={13} style={{ color: C.amber }} />
                        <span>Hours: <strong style={{ color: C.text }}>{profileData?.opening_time || '09:00:00'} - {profileData?.closing_time || '18:00:00'}</strong></span>
                      </div>

                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        background: 'rgba(13, 27, 38, 0.85)',
                        border: `1px solid ${C.border}`,
                        padding: '0.35rem 0.8rem',
                        borderRadius: '8px',
                        color: C.muted,
                      }}>
                        <Phone size={13} style={{ color: C.neon }} />
                        <span>Phone: <strong style={{ color: C.text }}>{profileData?.phone || '+919645318412'}</strong></span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Button: Edit Workshop Profile & Photo */}
                <div>
                  <button
                    type="button"
                    onClick={handleOpenProfileModal}
                    style={{
                      background: 'rgba(0, 245, 160, 0.08)',
                      color: C.neon,
                      border: `1.5px solid ${C.neonBorder}`,
                      backdropFilter: 'blur(8px)',
                      padding: '0.75rem 1.4rem',
                      borderRadius: '12px',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.55rem',
                      transition: 'all 0.2s ease',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = C.neon;
                      e.currentTarget.style.background = 'rgba(0, 245, 160, 0.16)';
                      e.currentTarget.style.boxShadow = `0 0 20px ${C.neonGlow}`;
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = C.neonBorder;
                      e.currentTarget.style.background = 'rgba(0, 245, 160, 0.08)';
                      e.currentTarget.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.3)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <Settings size={16} />
                    Edit Workshop
                  </button>
                </div>
              </div>
            </div>

            {/* Workshop Metrics (Sporty Dark Cards) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem',
            }}>
              {/* Stat 1: Pending */}
              <div style={{
                background: C.card,
                borderRadius: '16px',
                border: `1px solid ${C.border}`,
                padding: '1.25rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.1rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.amber; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = 'translateY(0)'; }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '14px',
                  background: C.amberDim,
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: C.amber,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <Clock size={24} />
                </div>
                <div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.75rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.1 }}>
                    {pendingJobs}
                  </div>
                  <div style={{ color: C.muted, fontSize: '0.82rem', fontWeight: 500, marginTop: '2px' }}>
                    Pending Requests
                  </div>
                </div>
              </div>

              {/* Stat 2: In Workshop */}
              <div style={{
                background: C.card,
                borderRadius: '16px',
                border: `1px solid ${C.border}`,
                padding: '1.25rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.1rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.blue; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = 'translateY(0)'; }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '14px',
                  background: C.blueDim,
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  color: C.blue,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <Wrench size={24} />
                </div>
                <div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.75rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.1 }}>
                    {activeJobs}
                  </div>
                  <div style={{ color: C.muted, fontSize: '0.82rem', fontWeight: 500, marginTop: '2px' }}>
                    In Workshop
                  </div>
                </div>
              </div>

              {/* Stat 3: Completed */}
              <div style={{
                background: C.card,
                borderRadius: '16px',
                border: `1px solid ${C.border}`,
                padding: '1.25rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.1rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.neon; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = 'translateY(0)'; }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '14px',
                  background: C.neonDim,
                  border: `1px solid ${C.neonBorder}`,
                  color: C.neon,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <CheckCircle size={24} />
                </div>
                <div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.75rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.1 }}>
                    {completedJobs}
                  </div>
                  <div style={{ color: C.muted, fontSize: '0.82rem', fontWeight: 500, marginTop: '2px' }}>
                    Completed Jobs
                  </div>
                </div>
              </div>

              {/* Stat 4: Revenue */}
              <div style={{
                background: C.card,
                borderRadius: '16px',
                border: `1px solid ${C.border}`,
                padding: '1.25rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.1rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.neon; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = 'translateY(0)'; }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '14px',
                  background: 'rgba(0, 245, 160, 0.1)',
                  border: `1px solid ${C.neonBorder}`,
                  color: C.neon,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <FileText size={24} />
                </div>
                <div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.75rem', fontWeight: 800, color: C.neon, lineHeight: 1.1 }}>
                    ₹{totalRevenue.toFixed(0)}
                  </div>
                  <div style={{ color: C.muted, fontSize: '0.82rem', fontWeight: 500, marginTop: '2px' }}>
                    Revenue Collected
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Bookings & Job Queue Table */}
        <div style={{
          background: C.card,
          borderRadius: '20px',
          border: `1px solid ${C.border}`,
          padding: '1.75rem',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.35)',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
            <div>
              <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.35rem', fontWeight: 700, color: '#ffffff', margin: 0 }}>
                Customer Appointments &amp; Service Queue
              </h2>
            </div>

            {/* Status Filter Tabs */}
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                style={{
                  background: statusFilter === 'ALL' ? C.neon : 'transparent',
                  color: statusFilter === 'ALL' ? '#070D12' : C.muted,
                  border: statusFilter === 'ALL' ? 'none' : `1px solid ${C.border}`,
                  borderRadius: '20px',
                  padding: '0.4rem 0.95rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                }}
              >
                All ({bookings.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('PENDING')}
                style={{
                  background: statusFilter === 'PENDING' ? C.amber : 'transparent',
                  color: statusFilter === 'PENDING' ? '#070D12' : C.muted,
                  border: statusFilter === 'PENDING' ? 'none' : `1px solid ${C.border}`,
                  borderRadius: '20px',
                  padding: '0.4rem 0.95rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                }}
              >
                Pending ({pendingJobs})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('ACTIVE')}
                style={{
                  background: statusFilter === 'ACTIVE' ? C.blue : 'transparent',
                  color: statusFilter === 'ACTIVE' ? '#070D12' : C.muted,
                  border: statusFilter === 'ACTIVE' ? 'none' : `1px solid ${C.border}`,
                  borderRadius: '20px',
                  padding: '0.4rem 0.95rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                }}
              >
                In Workshop ({activeJobs})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('COMPLETED')}
                style={{
                  background: statusFilter === 'COMPLETED' ? C.neon : 'transparent',
                  color: statusFilter === 'COMPLETED' ? '#070D12' : C.muted,
                  border: statusFilter === 'COMPLETED' ? 'none' : `1px solid ${C.border}`,
                  borderRadius: '20px',
                  padding: '0.4rem 0.95rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.18s',
                }}
              >
                Completed ({completedJobs})
              </button>
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem', color: C.muted }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: C.neonDim, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: C.neon, marginBottom: '0.85rem' }}>
                <Clock size={24} />
              </div>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                {statusFilter === 'ALL'
                  ? 'No customer bookings received yet.'
                  : `No appointments currently under '${statusFilter === 'ACTIVE' ? 'In Workshop' : statusFilter}'.`}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="sc-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: 'rgba(0, 245, 160, 0.05)', borderBottom: `1.5px solid ${C.border}` }}>
                    <th style={{ padding: '0.85rem 1rem', color: C.neon, fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Booking ID</th>
                    <th style={{ padding: '0.85rem 1rem', color: C.neon, fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Customer</th>
                    <th style={{ padding: '0.85rem 1rem', color: C.neon, fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Vehicle</th>
                    <th style={{ padding: '0.85rem 1rem', color: C.neon, fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Service Requested</th>
                    <th style={{ padding: '0.85rem 1rem', color: C.neon, fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Schedule</th>
                    <th style={{ padding: '0.85rem 1rem', color: C.neon, fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Status</th>
                    <th style={{ padding: '0.85rem 1rem', color: C.neon, fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b) => {
                    const badge = getStatusBadge(b.status);
                    return (
                      <tr
                        key={b.id}
                        style={{
                          borderBottom: `1px solid rgba(255, 255, 255, 0.05)`,
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(0, 245, 160, 0.03)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <td style={{ padding: '1rem', color: '#ffffff', fontWeight: 700, fontSize: '0.92rem' }}>
                          #{b.id}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ color: '#ffffff', fontWeight: 600, fontSize: '0.88rem' }}>{b.customer_name || 'Customer'}</div>
                          <div style={{ fontSize: '0.75rem', color: C.textDim, marginTop: '2px' }}>{b.customer_phone || b.customer_email}</div>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ color: '#ffffff', fontWeight: 600, fontSize: '0.88rem' }}>{b.vehicle_details?.make} {b.vehicle_details?.model}</div>
                          <span style={{
                            display: 'inline-block',
                            marginTop: '3px',
                            background: C.neonDim,
                            color: C.neon,
                            border: `1px solid ${C.neonBorder}`,
                            borderRadius: '6px',
                            padding: '1px 6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                          }}>
                            {b.vehicle_details?.registration_number}
                          </span>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ color: C.text, fontWeight: 600, fontSize: '0.88rem' }}>{b.service_type}</div>
                          {b.customer_notes && (
                            <div style={{ fontSize: '0.76rem', color: C.muted, marginTop: '2px', fontStyle: 'italic' }}>
                              "{b.customer_notes}"
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ color: '#ffffff', fontSize: '0.86rem', fontWeight: 600 }}>{b.booking_date}</div>
                          <div style={{ fontSize: '0.76rem', color: C.textDim, marginTop: '2px' }}>{b.preferred_time}</div>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{
                            display: 'inline-block',
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            padding: '0.28rem 0.75rem',
                            borderRadius: '8px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                          }}>
                            {b.status}
                          </span>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            {b.status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(b.id, 'ACCEPTED')}
                                  style={{
                                    background: 'linear-gradient(135deg, #00F5A0, #00C97A)',
                                    color: '#070D12',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '0.42rem 0.85rem',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    boxShadow: `0 0 12px ${C.neonGlow}`,
                                  }}
                                  title="Accept Appointment"
                                >
                                  <Check size={14} /> Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const reason = prompt('Reason for rejecting booking:');
                                    if (reason) handleUpdateStatus(b.id, 'REJECTED', reason);
                                  }}
                                  style={{
                                    background: C.redDim,
                                    border: `1px solid rgba(239, 68, 68, 0.35)`,
                                    color: C.red,
                                    borderRadius: '8px',
                                    padding: '0.42rem 0.6rem',
                                    fontSize: '0.78rem',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                  }}
                                  title="Reject"
                                >
                                  <X size={14} />
                                </button>
                              </>
                            )}

                            {b.status === 'ACCEPTED' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(b.id, 'IN_PROGRESS')}
                                style={{
                                  background: C.blueDim,
                                  border: `1px solid rgba(56, 189, 248, 0.35)`,
                                  color: C.blue,
                                  borderRadius: '8px',
                                  padding: '0.42rem 0.85rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                }}
                              >
                                <Wrench size={13} /> Start Service
                              </button>
                            )}

                            {b.status === 'IN_PROGRESS' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBookingForRecord(b);
                                  setRecordData({
                                    mileage_at_service: b.vehicle_details?.current_mileage || '',
                                    completion_date: new Date().toISOString().split('T')[0],
                                    work_performed: `Completed ${b.service_type}. All standard checks passed.`,
                                  });
                                  setShowRecordModal(true);
                                }}
                                style={{
                                  background: 'linear-gradient(135deg, #00F5A0, #00C97A)',
                                  color: '#070D12',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '0.42rem 0.85rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  boxShadow: `0 0 12px ${C.neonGlow}`,
                                }}
                              >
                                <CheckCircle size={14} /> Log &amp; Complete
                              </button>
                            )}

                            {b.service_record && (
                              <button
                                type="button"
                                onClick={() => setViewingRecord({ ...b.service_record, booking: b })}
                                style={{
                                  background: C.neonDim,
                                  color: C.neon,
                                  border: `1px solid ${C.neonBorder}`,
                                  borderRadius: '8px',
                                  padding: '0.42rem 0.75rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  cursor: 'pointer',
                                }}
                                title="View Logged Service Record"
                              >
                                <ClipboardCheck size={13} /> View Record
                              </button>
                            )}

                            {!b.has_invoice && (b.status === 'IN_PROGRESS' || b.status === 'COMPLETED') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBookingForInvoice(b);
                                  setShowInvoiceModal(true);
                                }}
                                style={{
                                  background: 'rgba(255, 255, 255, 0.05)',
                                  color: C.text,
                                  border: `1px solid ${C.border}`,
                                  borderRadius: '8px',
                                  padding: '0.42rem 0.75rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  cursor: 'pointer',
                                }}
                              >
                                <FileText size={13} /> Invoice
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Invoice Modal */}
      {showInvoiceModal && selectedBookingForInvoice && createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '1.25rem',
          boxSizing: 'border-box',
          overflowY: 'auto',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '640px',
            background: C.card,
            maxHeight: '90vh',
            overflowY: 'auto',
            borderRadius: '20px',
            padding: '2rem',
            border: `1.5px solid ${C.neonBorder}`,
            boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          }}>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.4rem', color: '#ffffff' }}>
              Create Invoice for Booking #{selectedBookingForInvoice.id}
            </h2>
            <p style={{ color: C.muted, fontSize: '0.85rem', marginBottom: '1.5rem' }}>
              Vehicle: <strong style={{ color: C.neon }}>{selectedBookingForInvoice.vehicle_details?.registration_number}</strong> • Customer: <strong style={{ color: '#fff' }}>{selectedBookingForInvoice.customer_name}</strong>
            </p>

            <form onSubmit={handleCreateInvoiceSubmit}>
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <label style={labelStyle}>Invoice Line Items</label>
                  <button
                    type="button"
                    onClick={handleAddInvoiceItem}
                    style={{
                      background: C.neonDim,
                      color: C.neon,
                      border: `1px solid ${C.neonBorder}`,
                      borderRadius: '8px',
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Plus size={14} /> Add Item
                  </button>
                </div>

                {invoiceItems.map((item, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 0.8fr 1.2fr auto', gap: '0.5rem', marginBottom: '0.6rem', alignItems: 'center' }}>
                    <select
                      style={inputStyle(false)}
                      value={item.item_type}
                      onChange={(e) => {
                        const copy = [...invoiceItems];
                        copy[idx].item_type = e.target.value;
                        setInvoiceItems(copy);
                      }}
                    >
                      <option value="LABOR">Labor</option>
                      <option value="PART">Part</option>
                      <option value="OTHER">Consumable</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Description"
                      required
                      style={inputStyle(false)}
                      value={item.description}
                      onChange={(e) => {
                        const copy = [...invoiceItems];
                        copy[idx].description = e.target.value;
                        setInvoiceItems(copy);
                      }}
                    />
                    <input
                      type="number"
                      min="1"
                      required
                      style={inputStyle(false)}
                      value={item.quantity}
                      onChange={(e) => {
                        const copy = [...invoiceItems];
                        copy[idx].quantity = e.target.value;
                        setInvoiceItems(copy);
                      }}
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      style={inputStyle(false)}
                      value={item.unit_price}
                      onChange={(e) => {
                        const copy = [...invoiceItems];
                        copy[idx].unit_price = e.target.value;
                        setInvoiceItems(copy);
                      }}
                    />
                    {invoiceItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveInvoiceItem(idx)}
                        style={{ background: 'none', border: 'none', color: C.red, cursor: 'pointer', padding: '4px' }}
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={labelStyle}>Invoice Notes</label>
                <textarea
                  style={{ ...inputStyle(false), minHeight: '70px', resize: 'vertical' }}
                  rows={2}
                  placeholder="Warranty info, parts replaced, recommendations..."
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${C.border}`,
                    color: C.muted,
                    borderRadius: '10px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    background: 'linear-gradient(135deg, #00F5A0, #00C97A)',
                    color: '#070D12',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '0.6rem 1.4rem',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: `0 0 16px ${C.neonGlow}`,
                  }}
                >
                  Generate &amp; Send Invoice
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Service Record Log Modal */}
      {showRecordModal && selectedBookingForRecord && createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '1.25rem',
          boxSizing: 'border-box',
          overflowY: 'auto',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '540px',
            background: C.card,
            borderRadius: '20px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '2rem',
            border: `1.5px solid ${C.neonBorder}`,
            boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          }}>
            <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.35rem', fontWeight: 700, marginBottom: '1.25rem', color: '#ffffff' }}>
              Log Service Record &amp; Complete Appointment
            </h2>
            <form onSubmit={handleLogRecordSubmit}>
              <div style={{ marginBottom: '1.1rem' }}>
                <label style={labelStyle}>Current Vehicle Odometer (km)</label>
                <input
                  type="number"
                  required
                  style={inputStyle(false)}
                  value={recordData.mileage_at_service}
                  onChange={(e) => setRecordData({ ...recordData, mileage_at_service: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1.1rem' }}>
                <label style={labelStyle}>Date of Completion</label>
                <input
                  type="date"
                  required
                  style={inputStyle(false)}
                  value={recordData.completion_date}
                  onChange={(e) => setRecordData({ ...recordData, completion_date: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={labelStyle}>Detailed Work Done</label>
                <textarea
                  required
                  rows={3}
                  style={{ ...inputStyle(false), minHeight: '80px', resize: 'vertical' }}
                  value={recordData.work_performed}
                  onChange={(e) => setRecordData({ ...recordData, work_performed: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${C.border}`,
                    color: C.muted,
                    borderRadius: '10px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRecord}
                  style={{
                    background: submittingRecord ? 'rgba(0, 245, 160, 0.4)' : 'linear-gradient(135deg, #00F5A0, #00C97A)',
                    color: '#070D12',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '0.6rem 1.4rem',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: submittingRecord ? 'not-allowed' : 'pointer',
                    boxShadow: `0 0 16px ${C.neonGlow}`,
                  }}
                >
                  {submittingRecord ? 'Saving & Sending Email...' : 'Complete & Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Viewing Service Record Modal */}
      {viewingRecord && createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '1.25rem',
          boxSizing: 'border-box',
          overflowY: 'auto',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '560px',
            background: C.card,
            borderRadius: '20px',
            padding: '2rem',
            maxHeight: '90vh',
            overflowY: 'auto',
            border: `1.5px solid ${C.neonBorder}`,
            boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: C.neonDim, color: C.neon, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ClipboardCheck size={22} />
                </div>
                <div>
                  <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.3rem', fontWeight: 700, margin: 0, color: '#ffffff' }}>Logged Service Record</h2>
                  <span style={{ fontSize: '0.8rem', color: C.muted }}>Booking #{viewingRecord.booking?.id} • {viewingRecord.booking?.vehicle_details?.registration_number}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ background: C.surface, borderRadius: '14px', padding: '1.1rem', border: `1px solid ${C.border}`, marginBottom: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.72rem', color: C.muted, fontWeight: 700, textTransform: 'uppercase' }}>Vehicle</span>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#ffffff', marginTop: '2px' }}>
                    {viewingRecord.booking?.vehicle_details?.make} {viewingRecord.booking?.vehicle_details?.model}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: C.neon, fontWeight: 700 }}>
                    {viewingRecord.booking?.vehicle_details?.registration_number}
                  </span>
                </div>

                <div>
                  <span style={{ fontSize: '0.72rem', color: C.muted, fontWeight: 700, textTransform: 'uppercase' }}>Service Type</span>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#ffffff', marginTop: '2px' }}>
                    {viewingRecord.service_type}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '0.72rem', color: C.muted, fontWeight: 700, textTransform: 'uppercase' }}>Odometer at Service</span>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '1.2rem', color: C.neon, marginTop: '2px' }}>
                    {viewingRecord.mileage_at_service} km
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '0.72rem', color: C.muted, fontWeight: 700, textTransform: 'uppercase' }}>Date Completed</span>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#ffffff', marginTop: '2px' }}>
                    {viewingRecord.completion_date}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <span style={{ fontSize: '0.75rem', color: C.muted, fontWeight: 700, textTransform: 'uppercase' }}>Detailed Work Done</span>
              <div style={{
                marginTop: '6px',
                padding: '0.9rem',
                background: C.surface,
                border: `1px solid ${C.border}`,
                borderRadius: '10px',
                fontSize: '0.88rem',
                color: C.text,
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
              }}>
                {viewingRecord.work_performed}
              </div>
            </div>

            {viewingRecord.next_due_mileage && (
              <div style={{ background: C.amberDim, border: '1px solid rgba(245, 158, 11, 0.35)', borderRadius: '10px', padding: '0.85rem 1rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: C.amber, textTransform: 'uppercase' }}>Next Scheduled Due</div>
                <div style={{ fontSize: '0.85rem', color: '#FDE68A', marginTop: '2px' }}>
                  Next service at <strong>{viewingRecord.next_due_mileage} km</strong> {viewingRecord.next_due_date ? `or by ${viewingRecord.next_due_date}` : ''}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                style={{
                  background: 'transparent',
                  border: `1px solid ${C.border}`,
                  color: C.muted,
                  borderRadius: '10px',
                  padding: '0.6rem 1.4rem',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Workshop Profile & Photo Modal */}
      {showProfileModal && createPortal(
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '1.25rem',
          boxSizing: 'border-box',
          overflowY: 'auto',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '640px',
            background: C.card,
            maxHeight: '90vh',
            overflowY: 'auto',
            borderRadius: '20px',
            padding: '2rem',
            border: `1.5px solid ${C.neonBorder}`,
            boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <h2 style={{ fontFamily: "'Outfit', sans-serif", fontSize: '1.4rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ffffff', margin: 0 }}>
                  <Building size={22} style={{ color: C.neon }} />
                  Workshop Profile &amp; Branding
                </h2>
                <p style={{ color: C.muted, fontSize: '0.84rem', marginTop: '3px', margin: 0 }}>
                  Customize workshop photo, address, operating hours, and service specialties
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {profileSuccessMsg && (
              <div style={{ background: C.neonDim, border: `1px solid ${C.neonBorder}`, borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', color: C.neon, fontSize: '0.86rem' }}>
                <CheckCircle size={18} />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            {profileError && (
              <div style={{ background: C.redDim, border: `1px solid rgba(239, 68, 68, 0.35)`, borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', color: C.red, fontSize: '0.86rem' }}>
                <AlertCircle size={18} />
                <span>{profileError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile}>
              {/* Profile Photo Upload Section */}
              <div style={{
                background: C.surface,
                border: `1px dashed ${C.neonBorder}`,
                borderRadius: '14px',
                padding: '1.25rem',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1.25rem',
              }}>
                <div>
                  {profileForm.photoPreview ? (
                    <img
                      src={profileForm.photoPreview}
                      alt="Workshop Preview"
                      style={{
                        width: '74px',
                        height: '74px',
                        borderRadius: '12px',
                        objectFit: 'cover',
                        border: `2px solid ${C.neon}`,
                        boxShadow: `0 0 16px ${C.neonGlow}`,
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '74px',
                      height: '74px',
                      borderRadius: '12px',
                      background: C.neonDim,
                      border: `1px dashed ${C.neonBorder}`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: C.neon,
                    }}>
                      <Camera size={26} />
                      <span style={{ fontSize: '0.65rem', marginTop: '3px' }}>No Photo</span>
                    </div>
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: '#ffffff', marginBottom: '0.35rem' }}>
                    Service Center Photo
                  </label>
                  <p style={{ fontSize: '0.8rem', color: C.muted, marginBottom: '0.75rem' }}>
                    Upload storefront, repair bay, or workshop branding photo (up to 5MB).
                  </p>
                  <label
                    htmlFor="profile-photo-input"
                    style={{
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      background: C.neonDim,
                      color: C.neon,
                      border: `1px solid ${C.neonBorder}`,
                      padding: '0.45rem 0.9rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                    }}
                  >
                    <Upload size={14} /> Choose Image
                  </label>
                  <input
                    id="profile-photo-input"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    style={{ display: 'none' }}
                  />
                </div>
              </div>

              {/* Center Name */}
              <div style={{ marginBottom: '1.1rem' }}>
                <label style={labelStyle}>Workshop / Service Center Name</label>
                <input
                  type="text"
                  required
                  style={inputStyle(false)}
                  placeholder="e.g. Apex Auto Care & Tires"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                />
              </div>

              {/* Description */}
              <div style={{ marginBottom: '1.1rem' }}>
                <label style={labelStyle}>About Workshop / Description</label>
                <textarea
                  style={{ ...inputStyle(false), minHeight: '65px', resize: 'vertical' }}
                  rows={2}
                  placeholder="Tell vehicle owners about your workshop facilities, certified technicians, experience..."
                  value={profileForm.description}
                  onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                />
              </div>

              {/* Services Offered */}
              <div style={{ marginBottom: '1.1rem' }}>
                <label style={labelStyle}>Specialties &amp; Services Offered (comma separated)</label>
                <input
                  type="text"
                  style={inputStyle(false)}
                  placeholder="e.g. Oil Change, Wheel Alignment, Brake Service, AC Repair, Diagnostics"
                  value={profileForm.services_offered}
                  onChange={(e) => setProfileForm({ ...profileForm, services_offered: e.target.value })}
                />
              </div>

              {/* City and Address */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '1rem', marginBottom: '1.1rem' }}>
                <div>
                  <label style={labelStyle}>City</label>
                  <input
                    type="text"
                    required
                    style={inputStyle(false)}
                    placeholder="e.g. Mumbai"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Street Address</label>
                  <input
                    type="text"
                    required
                    style={inputStyle(false)}
                    placeholder="e.g. Plot 104, Highway Road"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  />
                </div>
              </div>

              {/* Phone and Email */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.1rem' }}>
                <div>
                  <label style={labelStyle}>Workshop Contact Phone</label>
                  <input
                    type="tel"
                    required
                    style={inputStyle(false)}
                    placeholder="+91 9876543210"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Business Email</label>
                  <input
                    type="email"
                    required
                    style={inputStyle(false)}
                    placeholder="service@apexautocare.com"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  />
                </div>
              </div>

              {/* Operating Hours */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={labelStyle}>Opening Time</label>
                  <input
                    type="time"
                    required
                    style={inputStyle(false)}
                    value={profileForm.opening_time.slice(0, 5)}
                    onChange={(e) => setProfileForm({ ...profileForm, opening_time: e.target.value })}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Closing Time</label>
                  <input
                    type="time"
                    required
                    style={inputStyle(false)}
                    value={profileForm.closing_time.slice(0, 5)}
                    onChange={(e) => setProfileForm({ ...profileForm, closing_time: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${C.border}`,
                    color: C.muted,
                    borderRadius: '10px',
                    padding: '0.6rem 1.25rem',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    background: 'linear-gradient(135deg, #00F5A0, #00C97A)',
                    color: '#070D12',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '0.6rem 1.4rem',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: savingProfile ? 'not-allowed' : 'pointer',
                    boxShadow: `0 0 16px ${C.neonGlow}`,
                  }}
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving Workshop Profile...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Spin, Picker and Table Styles */}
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
        .sc-table th {
          background: rgba(0, 245, 160, 0.06) !important;
          color: #00F5A0 !important;
          border-bottom: 1.5px solid rgba(0, 245, 160, 0.2) !important;
        }
        .sc-table td {
          background: transparent !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
          color: #E8F4F0 !important;
        }
        .sc-table tr:hover td {
          background: rgba(0, 245, 160, 0.05) !important;
        }
      `}</style>
    </div>
  );
};

export default ServiceCenterDashboard;
