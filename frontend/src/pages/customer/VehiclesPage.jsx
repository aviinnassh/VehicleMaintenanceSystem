import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import apiClient from '../../api/apiClient';
import {
  Car,
  Plus,
  Trash2,
  Edit3,
  Gauge,
  Check,
  AlertCircle,
  Camera,
  Upload,
  X,
  Calendar,
  Fuel,
  Wrench,
  CreditCard,
  Sparkles,
} from 'lucide-react';

const VehiclesPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMileageId, setEditingMileageId] = useState(null);
  const [newMileage, setNewMileage] = useState('');
  const [uploadingVehicleId, setUploadingVehicleId] = useState(null);

  // Add Vehicle Form State
  const [formData, setFormData] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    registration_number: '',
    fuel_type: 'PETROL',
    vehicle_type: 'FOUR_WHEELER',
    current_mileage: '',
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const fileInputRef = useRef(null);

  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const fetchVehicles = async () => {
    try {
      const res = await apiClient.get('/vehicles/');
      setVehicles(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  // Handle Photo selection for Add modal
  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file (PNG, JPG, JPEG, WEBP).');
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setError('');
    }
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    handleRemovePhoto();
    setError('');
    setFieldErrors({});
    setFormData({
      make: '',
      model: '',
      year: new Date().getFullYear(),
      registration_number: '',
      fuel_type: 'PETROL',
      vehicle_type: 'FOUR_WHEELER',
      current_mileage: '',
    });
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      const data = new FormData();
      data.append('make', formData.make.trim());
      data.append('model', formData.model.trim());
      data.append('year', formData.year);
      data.append('registration_number', formData.registration_number.trim().toUpperCase());
      data.append('fuel_type', formData.fuel_type);
      data.append('vehicle_type', formData.vehicle_type || 'FOUR_WHEELER');
      data.append('current_mileage', formData.current_mileage || 0);

      if (photoFile) {
        data.append('photo', photoFile);
      }

      await apiClient.post('/vehicles/', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      handleCloseModal();
      fetchVehicles();
    } catch (err) {
      console.error(err);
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
        setError(bannerMsg || (Object.keys(mappedErrors).length > 0 ? 'Please review the vehicle inputs highlighted below.' : 'Failed to add vehicle.'));
      } else {
        setError('Failed to add vehicle. Please verify your inputs.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Direct quick photo update on an existing vehicle card
  const handleCardPhotoUpload = async (vehicleId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, WEBP).');
      return;
    }

    setUploadingVehicleId(vehicleId);
    try {
      const data = new FormData();
      data.append('photo', file);

      await apiClient.patch(`/vehicles/${vehicleId}/`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      fetchVehicles();
    } catch (err) {
      console.error('Failed to update vehicle photo:', err);
      alert('Failed to update vehicle photo. Please try again.');
    } finally {
      setUploadingVehicleId(null);
    }
  };

  const handleUpdateMileage = async (vehicleId) => {
    if (!newMileage) return;
    try {
      await apiClient.patch(`/vehicles/${vehicleId}/`, {
        current_mileage: parseInt(newMileage, 10),
      });
      setEditingMileageId(null);
      setNewMileage('');
      fetchVehicles();
    } catch (err) {
      console.error('Failed to update mileage:', err);
      const msg = err.response?.data?.current_mileage?.[0] || err.response?.data?.detail || 'Failed to update mileage.';
      alert(msg);
    }
  };

  const handleDelete = async (vehicleId) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) return;
    try {
      await apiClient.delete(`/vehicles/${vehicleId}/`);
      fetchVehicles();
    } catch (err) {
      console.error(err);
      alert('Failed to delete vehicle.');
    }
  };

  return (
    <div className="fade-in" style={{ background: 'transparent' }}>
      {/* ═══════════════════════════════════════════════════════════════
          HERO HEADER — full-width, sporty sports car on right
         ═══════════════════════════════════════════════════════════════ */}
      <div style={{
        position: 'relative',
        width: '100%',
        minHeight: '220px',
        overflow: 'hidden',
        borderBottom: '1px solid rgba(0, 245, 160, 0.14)',
        marginBottom: '2.5rem',
      }}>
        {/* Background Car Image Layer */}
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url('/sporty-car-hero.jpg'), url('/dashboard-hero-bg.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center right',
          zIndex: 0,
        }} />

        {/* Gradient Overlay */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(90deg, #060C13 0%, rgba(6, 12, 19, 0.96) 42%, rgba(6, 12, 19, 0.65) 68%, rgba(6, 12, 19, 0.15) 92%, transparent 100%)',
          zIndex: 1,
        }} />

        {/* Neon top accent line */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
          background: 'linear-gradient(90deg, transparent 0%, #00F5A0 30%, #00D084 60%, transparent 100%)',
          opacity: 0.6, zIndex: 2,
        }} />

        {/* Bottom fade */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: '40px',
          background: 'linear-gradient(to top, #070D12 0%, transparent 100%)',
          zIndex: 2,
        }} />

        {/* Content Container */}
        <div style={{
          position: 'relative',
          zIndex: 3,
          maxWidth: '1440px',
          margin: '0 auto',
          padding: '2.5rem 1rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.5rem',
        }}>
          {/* Left: Icon Box + Title & Subtitle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '18px',
              background: 'rgba(8, 16, 24, 0.85)',
              backdropFilter: 'blur(12px)',
              border: '1.5px solid #00F5A0',
              boxShadow: '0 0 22px rgba(0, 245, 160, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#00F5A0',
              flexShrink: 0,
            }}>
              <Car size={32} />
            </div>
            <div>
              <h1 style={{
                fontSize: 'clamp(1.8rem, 3.5vw, 2.4rem)',
                fontWeight: 800,
                color: '#FFFFFF',
                margin: 0,
                letterSpacing: '-0.02em',
                fontFamily: 'Outfit, sans-serif',
                lineHeight: 1.15,
              }}>
                My Garage & <span style={{
                  color: '#00F5A0',
                  fontStyle: 'italic',
                  textShadow: '0 0 25px rgba(0, 245, 160, 0.55)',
                }}>Vehicles</span>
              </h1>
              <p style={{
                color: '#94A3B8',
                fontSize: '0.92rem',
                margin: '0.4rem 0 0 0',
              }}>
                Manage vehicle profiles, photos, mileage, and maintenance readiness
              </p>
            </div>
          </div>

          {/* Right: + Add Vehicle Button */}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            style={{
              background: 'linear-gradient(135deg, #00F5A0 0%, #00C97A 100%)',
              color: '#061912',
              fontWeight: 800,
              fontSize: '0.95rem',
              padding: '0.75rem 1.65rem',
              borderRadius: '9999px',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 0 25px rgba(0, 245, 160, 0.45)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 0 35px rgba(0, 245, 160, 0.65)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 0 25px rgba(0, 245, 160, 0.45)';
            }}
          >
            <Plus size={18} strokeWidth={2.5} /> Add Vehicle
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          MAIN CONTENT AREA: VEHICLES LIST
         ═══════════════════════════════════════════════════════════════ */}
      <div style={{ maxWidth: '1500px', margin: '0 auto', padding: '0 1rem 4rem' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '40vh', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', border: '3px solid rgba(0,245,160,0.2)', borderTopColor: '#00F5A0', animation: 'spin 1s linear infinite' }} />
            <p style={{ color: '#8E9EAA', fontSize: '0.88rem' }}>Loading vehicles...</p>
          </div>
        ) : vehicles.length === 0 ? (
          <div style={{
            background: 'linear-gradient(145deg, rgba(10,20,30,0.95), rgba(6,12,19,0.98))',
            border: '1px solid rgba(0,245,160,0.18)',
            borderRadius: '18px',
            padding: '2.5rem 2rem',
            textAlign: 'center',
            boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
          }}>
            <Car size={42} style={{ color: '#00F5A0', opacity: 0.7, marginBottom: '0.85rem' }} />
            <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF', fontWeight: 800, marginBottom: '0.35rem' }}>No vehicles in your garage yet</h3>
            <p style={{ color: '#8E9EAA', maxWidth: '440px', margin: '0 auto 1.25rem', fontSize: '0.85rem' }}>
              Add your vehicle to track maintenance schedules, unlock predictive health diagnostics, and book appointments directly.
            </p>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              style={{
                background: 'linear-gradient(135deg, #00F5A0 0%, #00C97A 100%)',
                color: '#061912',
                fontWeight: 800,
                fontSize: '0.85rem',
                padding: '0.6rem 1.35rem',
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 0 20px rgba(0, 245, 160, 0.45)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Plus size={16} strokeWidth={2.5} /> Add Your Vehicle Now
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {vehicles.map((v) => (
              <div
                key={v.id}
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  background: 'linear-gradient(135deg, rgba(10, 20, 30, 0.94) 0%, rgba(6, 12, 19, 0.98) 100%)',
                  backdropFilter: 'blur(16px)',
                  border: '1.5px solid rgba(0, 245, 160, 0.28)',
                  borderRadius: '18px',
                  padding: '0.9rem 1.4rem',
                  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.5)',
                  transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#00F5A0';
                  e.currentTarget.style.boxShadow = '0 16px 40px rgba(0, 0, 0, 0.65), 0 0 18px rgba(0, 245, 160, 0.16)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(0, 245, 160, 0.28)';
                  e.currentTarget.style.boxShadow = '0 12px 30px rgba(0, 0, 0, 0.5)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {/* Diagonal Sporty Neon Stripes in Background Right */}
                <div style={{
                  position: 'absolute',
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: '240px',
                  backgroundImage: 'repeating-linear-gradient(-55deg, transparent, transparent 11px, rgba(0, 245, 160, 0.05) 11px, rgba(0, 245, 160, 0.05) 22px)',
                  pointerEvents: 'none',
                }} />

                {/* Top Right: Delete Button */}
                <button
                  type="button"
                  onClick={() => handleDelete(v.id)}
                  style={{
                    position: 'absolute',
                    top: '0.9rem',
                    right: '1.2rem',
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: '#94A3B8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    zIndex: 2,
                  }}
                  title="Remove vehicle"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.18)';
                    e.currentTarget.style.borderColor = '#EF4444';
                    e.currentTarget.style.color = '#EF4444';
                    e.currentTarget.style.boxShadow = '0 0 12px rgba(239, 68, 68, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                    e.currentTarget.style.color = '#94A3B8';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <Trash2 size={14} />
                </button>

                {/* Top Section: Photo Frame + Details */}
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', marginBottom: '0.75rem', zIndex: 1 }}>
                  {/* Squircle Photo Frame */}
                  <div style={{
                    position: 'relative',
                    width: '72px',
                    height: '72px',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    flexShrink: 0,
                    background: '#091017',
                    border: '1.5px solid #00F5A0',
                    boxShadow: '0 0 14px rgba(0, 245, 160, 0.28)',
                  }}>
                    {v.photo_url || v.photo ? (
                      <img
                        src={v.photo_url || v.photo}
                        alt={`${v.make} ${v.model}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'linear-gradient(135deg, rgba(0, 245, 160, 0.12) 0%, rgba(6, 12, 19, 0.95) 100%)',
                        color: '#00F5A0',
                      }}>
                        <Car size={30} style={{ opacity: 0.85 }} />
                      </div>
                    )}

                    {/* Quick Camera Upload Overlay */}
                    <label
                      htmlFor={`card-photo-${v.id}`}
                      style={{
                        position: 'absolute',
                        bottom: '3px',
                        right: '3px',
                        background: 'rgba(6, 12, 19, 0.9)',
                        border: '1px solid rgba(0, 245, 160, 0.5)',
                        color: '#00F5A0',
                        borderRadius: '50%',
                        width: '20px',
                        height: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.6)',
                        transition: 'transform 0.15s ease',
                      }}
                      title="Upload or Change Vehicle Photo"
                      onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.15)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                    >
                      <Camera size={10} />
                    </label>
                    <input
                      id={`card-photo-${v.id}`}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleCardPhotoUpload(v.id, e)}
                      disabled={uploadingVehicleId === v.id}
                    />
                  </div>

                  {/* Title & Badges */}
                  <div style={{ flex: 1, minWidth: '180px' }}>
                    <h2 style={{
                      fontSize: '1.2rem',
                      fontWeight: 800,
                      color: '#FFFFFF',
                      margin: '0 0 0.35rem 0',
                      letterSpacing: '-0.02em',
                      fontFamily: 'Outfit, sans-serif',
                    }}>
                      {v.make} {v.model}
                    </h2>

                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      {/* Registration Number Pill */}
                      <span style={{
                        background: 'rgba(0, 245, 160, 0.08)',
                        color: '#00F5A0',
                        border: '1px solid rgba(0, 245, 160, 0.45)',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '9999px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        boxShadow: '0 0 10px rgba(0, 245, 160, 0.1)',
                      }}>
                        <CreditCard size={12} /> {v.registration_number}
                      </span>

                      {/* Classification Pill */}
                      <span style={{
                        background: 'rgba(0, 245, 160, 0.08)',
                        color: '#00F5A0',
                        border: '1px solid rgba(0, 245, 160, 0.45)',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '9999px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        boxShadow: '0 0 10px rgba(0, 245, 160, 0.1)',
                      }}>
                        {v.vehicle_type === 'TWO_WHEELER' ? '🏍️ 2-Wheeler' : <><Car size={12} /> 4-Wheeler</>}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Middle Stats Row (3 Metrics with Subtle Dividers) */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '0.75rem',
                  padding: '0.55rem 0',
                  borderTop: '1px solid rgba(255, 255, 255, 0.07)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
                  marginBottom: '0.75rem',
                }}>
                  {/* Metric 1: Odometer */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    paddingRight: '0.65rem',
                    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                  }}>
                    <div style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      background: 'rgba(0, 245, 160, 0.12)',
                      border: '1px solid rgba(0, 245, 160, 0.3)',
                      color: '#00F5A0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Gauge size={15} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.7rem', color: '#8E9EAA', fontWeight: 600 }}>
                        Odometer:
                      </div>
                      {editingMileageId === v.id ? (
                        <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', marginTop: '2px' }}>
                          <input
                            type="number"
                            className="form-control"
                            style={{ width: '80px', padding: '0.15rem 0.35rem', fontSize: '0.78rem' }}
                            value={newMileage}
                            onChange={(e) => setNewMileage(e.target.value)}
                            placeholder={v.current_mileage.toString()}
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateMileage(v.id)}
                            className="btn btn-primary btn-sm"
                            style={{ padding: '0.15rem 0.4rem' }}
                            title="Save mileage"
                          >
                            <Check size={12} />
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span style={{ fontSize: '0.98rem', fontWeight: 800, color: '#FFFFFF', fontFamily: 'Outfit, sans-serif' }}>
                            {v.current_mileage.toLocaleString()} km
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMileageId(v.id);
                              setNewMileage(v.current_mileage.toString());
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#00F5A0',
                              cursor: 'pointer',
                              padding: '2px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              opacity: 0.8,
                            }}
                            title="Update Odometer"
                            onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.opacity = '0.8'; }}
                          >
                            <Edit3 size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Metric 2: Manufacturing Year */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    paddingRight: '0.65rem',
                    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                  }}>
                    <div style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      background: 'rgba(0, 245, 160, 0.12)',
                      border: '1px solid rgba(0, 245, 160, 0.3)',
                      color: '#00F5A0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Calendar size={15} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: '#8E9EAA', fontWeight: 600 }}>
                        Year:
                      </div>
                      <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#FFFFFF', fontFamily: 'Outfit, sans-serif' }}>
                        {v.year}
                      </div>
                    </div>
                  </div>

                  {/* Metric 3: Fuel Type */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                  }}>
                    <div style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '8px',
                      background: 'rgba(0, 245, 160, 0.12)',
                      border: '1px solid rgba(0, 245, 160, 0.3)',
                      color: '#00F5A0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Fuel size={15} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', color: '#8E9EAA', fontWeight: 600 }}>
                        Fuel:
                      </div>
                      <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#FFFFFF', fontFamily: 'Outfit, sans-serif' }}>
                        {v.fuel_type}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Full-width Book Service Button */}
                <Link
                  to={`/book?vehicle_id=${v.id}`}
                  style={{
                    width: '100%',
                    borderRadius: '9999px',
                    padding: '0.5rem 1.25rem',
                    background: 'rgba(0, 245, 160, 0.04)',
                    border: '1px solid rgba(0, 245, 160, 0.45)',
                    color: '#00F5A0',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    textDecoration: 'none',
                    transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                    boxShadow: '0 0 12px rgba(0, 245, 160, 0.08)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#00F5A0';
                    e.currentTarget.style.color = '#061912';
                    e.currentTarget.style.borderColor = '#00F5A0';
                    e.currentTarget.style.boxShadow = '0 0 22px rgba(0, 245, 160, 0.55)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(0, 245, 160, 0.04)';
                    e.currentTarget.style.color = '#00F5A0';
                    e.currentTarget.style.borderColor = 'rgba(0, 245, 160, 0.45)';
                    e.currentTarget.style.boxShadow = '0 0 12px rgba(0, 245, 160, 0.08)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <Wrench size={15} /> Book Service for this Vehicle
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ADD VEHICLE MODAL (Portal to body)
         ═══════════════════════════════════════════════════════════════ */}
      {showAddModal && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(6, 12, 19, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '1.25rem',
            boxSizing: 'border-box',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '620px',
              background: 'linear-gradient(135deg, #0B141D 0%, #070D12 100%)',
              maxHeight: 'min(92vh, 840px)',
              borderRadius: '24px',
              border: '1px solid rgba(0, 245, 160, 0.3)',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85), 0 0 35px rgba(0, 245, 160, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1.4rem 1.75rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                background: '#0B141D',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'rgba(0, 245, 160, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#00F5A0',
                  }}
                >
                  <Car size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF', margin: 0, fontFamily: 'Outfit, sans-serif' }}>
                    Add New Vehicle
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: '#8E9EAA', margin: '2px 0 0 0' }}>
                    Register a car or bike to your garage
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '1.5rem 1.75rem',
                  overflowY: 'auto',
                  flex: 1,
                  scrollbarWidth: 'thin',
                  scrollbarColor: 'rgba(0, 245, 160, 0.25) transparent',
                }}
              >
                {error && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                      padding: '0.85rem 1rem',
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '10px',
                      color: '#EF4444',
                      fontSize: '0.85rem',
                      marginBottom: '1.25rem',
                    }}
                  >
                    <AlertCircle size={18} style={{ flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                )}

                {/* Profile Photo Uploader Section */}
                <div style={{ marginBottom: '1.35rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.5rem' }}>
                    Vehicle Profile Photo <span style={{ fontWeight: 400, color: '#64748B' }}>(Optional)</span>
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1.25rem',
                      padding: '0.9rem 1.15rem',
                      background: '#091017',
                      border: '1.5px dashed rgba(0, 245, 160, 0.25)',
                      borderRadius: '14px',
                      transition: 'border-color 0.2s',
                    }}
                  >
                    {photoPreview ? (
                      <div
                        style={{
                          position: 'relative',
                          width: '76px',
                          height: '76px',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          flexShrink: 0,
                          border: '2px solid #00F5A0',
                          boxShadow: '0 4px 10px rgba(0, 0, 0, 0.4)',
                        }}
                      >
                        <img
                          src={photoPreview}
                          alt="Vehicle preview"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          style={{
                            position: 'absolute',
                            top: '3px',
                            right: '3px',
                            background: 'rgba(15, 23, 42, 0.85)',
                            border: 'none',
                            color: '#FFFFFF',
                            borderRadius: '50%',
                            width: '20px',
                            height: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                          }}
                          title="Remove photo"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ) : (
                      <div
                        style={{
                          width: '76px',
                          height: '76px',
                          borderRadius: '12px',
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1.5px dashed rgba(255, 255, 255, 0.15)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          color: '#64748B',
                        }}
                      >
                        <Camera size={22} style={{ color: '#00F5A0', marginBottom: '3px' }} />
                        <span style={{ fontSize: '0.66rem', fontWeight: 500, color: '#8E9EAA' }}>No Photo</span>
                      </div>
                    )}

                    <div style={{ flex: 1 }}>
                      <input
                        ref={fileInputRef}
                        type="file"
                        id="vehicle-photo-upload"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handlePhotoChange}
                      />
                      <label
                        htmlFor="vehicle-photo-upload"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          padding: '0.5rem 0.95rem',
                          background: 'rgba(255, 255, 255, 0.06)',
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          borderRadius: '8px',
                          color: '#FFFFFF',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Upload size={14} style={{ color: '#00F5A0' }} /> {photoPreview ? 'Change Photo' : 'Select Photo'}
                      </label>
                      <p style={{ fontSize: '0.74rem', color: '#8E9EAA', marginTop: '0.4rem', margin: 0 }}>
                        JPG, PNG, WebP up to 5MB. Photo will appear on your garage cards.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Vehicle Classification: Two-Wheeler vs Four-Wheeler */}
                <div style={{ marginBottom: '1.35rem' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.5rem' }}>
                    Vehicle Classification
                  </label>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, vehicle_type: 'TWO_WHEELER' })}
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '12px',
                        border: formData.vehicle_type === 'TWO_WHEELER' ? '2px solid #00F5A0' : '1.5px solid rgba(255, 255, 255, 0.12)',
                        background: formData.vehicle_type === 'TWO_WHEELER' ? 'rgba(0, 245, 160, 0.12)' : '#091017',
                        color: formData.vehicle_type === 'TWO_WHEELER' ? '#FFFFFF' : '#8E9EAA',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        boxShadow: formData.vehicle_type === 'TWO_WHEELER' ? '0 0 15px rgba(0, 245, 160, 0.25)' : 'none',
                      }}
                    >
                      <span style={{ fontSize: '1.5rem' }}>🏍️</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: formData.vehicle_type === 'TWO_WHEELER' ? '#00F5A0' : '#FFFFFF' }}>Two-Wheeler</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Motorcycle, Scooter, EV</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, vehicle_type: 'FOUR_WHEELER' })}
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: '12px',
                        border: formData.vehicle_type === 'FOUR_WHEELER' ? '2px solid #00F5A0' : '1.5px solid rgba(255, 255, 255, 0.12)',
                        background: formData.vehicle_type === 'FOUR_WHEELER' ? 'rgba(0, 245, 160, 0.12)' : '#091017',
                        color: formData.vehicle_type === 'FOUR_WHEELER' ? '#FFFFFF' : '#8E9EAA',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        boxShadow: formData.vehicle_type === 'FOUR_WHEELER' ? '0 0 15px rgba(0, 245, 160, 0.25)' : 'none',
                      }}
                    >
                      <span style={{ fontSize: '1.5rem' }}>🚗</span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: formData.vehicle_type === 'FOUR_WHEELER' ? '#00F5A0' : '#FFFFFF' }}>Four-Wheeler</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Car, Sedan, SUV, Van</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Make & Model */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.4rem' }}>
                      Make / Brand
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Honda, Hyundai, BMW"
                      className={`form-control ${fieldErrors.make ? 'is-invalid' : ''}`}
                      style={{
                        background: '#091017',
                        border: fieldErrors.make ? '1.5px solid #EF4444' : '1.5px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        padding: '0.65rem 0.85rem',
                        fontSize: '0.88rem',
                        color: '#FFFFFF',
                      }}
                      value={formData.make}
                      onChange={(e) => {
                        setFormData({ ...formData, make: e.target.value });
                        if (fieldErrors.make) setFieldErrors({ ...fieldErrors, make: '' });
                      }}
                    />
                    {fieldErrors.make && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#EF4444', fontSize: '0.74rem', marginTop: '0.3rem' }}>
                        <AlertCircle size={13} /> {fieldErrors.make}
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.4rem' }}>
                      Model
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Activa, City, M3"
                      className={`form-control ${fieldErrors.model ? 'is-invalid' : ''}`}
                      style={{
                        background: '#091017',
                        border: fieldErrors.model ? '1.5px solid #EF4444' : '1.5px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        padding: '0.65rem 0.85rem',
                        fontSize: '0.88rem',
                        color: '#FFFFFF',
                      }}
                      value={formData.model}
                      onChange={(e) => {
                        const newModel = e.target.value;
                        const twoWheelerKeywords = ['activa', 'jupiter', 'splendor', 'pulsar', 'bullet', 'classic 350', 'duke', 'r15', 'apache', 'shine', 'access', 'ntorq', 'dio', 'ola', 'ather'];
                        const isTwoWheeler = twoWheelerKeywords.some(kw => newModel.toLowerCase().includes(kw));
                        setFormData({
                          ...formData,
                          model: newModel,
                          vehicle_type: isTwoWheeler ? 'TWO_WHEELER' : formData.vehicle_type
                        });
                        if (fieldErrors.model) setFieldErrors({ ...fieldErrors, model: '' });
                      }}
                    />
                    {fieldErrors.model && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#EF4444', fontSize: '0.74rem', marginTop: '0.3rem' }}>
                        <AlertCircle size={13} /> {fieldErrors.model}
                      </div>
                    )}
                  </div>
                </div>

                {/* Registration & Manufacturing Year */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.4rem' }}>
                      Registration Number
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. MH02AB1234"
                      className={`form-control ${fieldErrors.registration_number ? 'is-invalid' : ''}`}
                      style={{
                        background: '#091017',
                        border: fieldErrors.registration_number ? '1.5px solid #EF4444' : '1.5px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        padding: '0.65rem 0.85rem',
                        fontSize: '0.88rem',
                        color: '#FFFFFF',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        fontWeight: 600,
                      }}
                      value={formData.registration_number}
                      onChange={(e) => {
                        setFormData({ ...formData, registration_number: e.target.value.toUpperCase() });
                        if (fieldErrors.registration_number) setFieldErrors({ ...fieldErrors, registration_number: '' });
                      }}
                    />
                    {fieldErrors.registration_number && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#EF4444', fontSize: '0.74rem', marginTop: '0.3rem' }}>
                        <AlertCircle size={13} /> {fieldErrors.registration_number}
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.4rem' }}>
                      Manufacturing Year
                    </label>
                    <input
                      type="number"
                      required
                      className={`form-control ${fieldErrors.year ? 'is-invalid' : ''}`}
                      style={{
                        background: '#091017',
                        border: fieldErrors.year ? '1.5px solid #EF4444' : '1.5px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        padding: '0.65rem 0.85rem',
                        fontSize: '0.88rem',
                        color: '#FFFFFF',
                      }}
                      value={formData.year}
                      onChange={(e) => {
                        setFormData({ ...formData, year: parseInt(e.target.value, 10) || '' });
                        if (fieldErrors.year) setFieldErrors({ ...fieldErrors, year: '' });
                      }}
                    />
                    {fieldErrors.year && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#EF4444', fontSize: '0.74rem', marginTop: '0.3rem' }}>
                        <AlertCircle size={13} /> {fieldErrors.year}
                      </div>
                    )}
                  </div>
                </div>

                {/* Mileage & Fuel Type */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem', marginBottom: '0.5rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.4rem' }}>
                      Odometer (km)
                    </label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 15400"
                      className={`form-control ${fieldErrors.current_mileage ? 'is-invalid' : ''}`}
                      style={{
                        background: '#091017',
                        border: fieldErrors.current_mileage ? '1.5px solid #EF4444' : '1.5px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        padding: '0.65rem 0.85rem',
                        fontSize: '0.88rem',
                        color: '#FFFFFF',
                      }}
                      value={formData.current_mileage}
                      onChange={(e) => {
                        setFormData({ ...formData, current_mileage: e.target.value });
                        if (fieldErrors.current_mileage) setFieldErrors({ ...fieldErrors, current_mileage: '' });
                      }}
                    />
                    {fieldErrors.current_mileage && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#EF4444', fontSize: '0.74rem', marginTop: '0.3rem' }}>
                        <AlertCircle size={13} /> {fieldErrors.current_mileage}
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#E2E8F0', marginBottom: '0.4rem' }}>
                      Fuel Type
                    </label>
                    <select
                      className="form-control"
                      style={{
                        background: '#091017',
                        border: '1.5px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '10px',
                        padding: '0.65rem 0.85rem',
                        fontSize: '0.88rem',
                        color: '#FFFFFF',
                      }}
                      value={formData.fuel_type}
                      onChange={(e) => setFormData({ ...formData, fuel_type: e.target.value })}
                    >
                      <option value="PETROL">Petrol</option>
                      <option value="DIESEL">Diesel</option>
                      <option value="ELECTRIC">Electric (EV)</option>
                      <option value="HYBRID">Hybrid</option>
                      <option value="CNG">CNG</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '1.15rem 1.75rem',
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  background: '#0B141D',
                  flexShrink: 0,
                }}
              >
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={{
                    padding: '0.65rem 1.25rem',
                    borderRadius: '10px',
                    border: '1.5px solid rgba(255, 255, 255, 0.14)',
                    background: 'rgba(255, 255, 255, 0.06)',
                    color: '#FFFFFF',
                    fontWeight: 600,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.65rem 1.5rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #00F5A0 0%, #00D084 100%)',
                    color: '#051912',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 0 20px rgba(0, 245, 160, 0.45)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    opacity: submitting ? 0.7 : 1,
                    transition: 'all 0.15s ease',
                  }}
                  disabled={submitting}
                >
                  {submitting ? 'Adding Vehicle...' : (
                    <>
                      <Plus size={16} /> Save Vehicle
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default VehiclesPage;
