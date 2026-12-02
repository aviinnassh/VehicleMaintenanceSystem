import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';
import {
  Bell,
  CheckCheck,
  Trash2,
  RefreshCw,
  FileText,
  Calendar,
  Wrench,
  AlertTriangle,
  Info,
  ExternalLink,
  Search,
  Check,
  Clock,
  Zap,
  ShieldCheck,
} from 'lucide-react';

/* ─── Design tokens ──────────────────────────────────────── */
const C = {
  bg:        '#070D12',
  surface:   '#0A121A',
  card:      '#0D1B26',
  cardHover: '#112232',
  neon:      '#00F5A0',
  neonDim:   'rgba(0,245,160,0.18)',
  neonBorder:'rgba(0,245,160,0.28)',
  muted:     '#8E9EAA',
  text:      '#E8F4F0',
  textDim:   '#6B8A98',
  red:       '#EF4444',
  redDim:    'rgba(239,68,68,0.15)',
  amber:     '#F59E0B',
  amberDim:  'rgba(245,158,11,0.15)',
  blue:      '#38BDF8',
  blueDim:   'rgba(56,189,248,0.15)',
  border:    'rgba(0,245,160,0.14)',
};

const NotificationsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/notifications/');
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markAsRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await apiClient.patch(`/notifications/${id}/`, { is_read: true });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) { console.error('Failed to mark as read:', err); }
  };

  const markAllAsRead = async () => {
    try {
      setActionLoading(true);
      try {
        await apiClient.post('/notifications/mark-all-read/');
      } catch {
        const unread = notifications.filter(n => !n.is_read);
        for (const n of unread) await apiClient.patch(`/notifications/${n.id}/`, { is_read: true });
      }
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) { console.error('Failed to mark all as read:', err); }
    finally { setActionLoading(false); }
  };

  const deleteNotification = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await apiClient.delete(`/notifications/${id}/`);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) { console.error('Failed to delete:', err); }
  };

  const clearAllRead = async () => {
    if (!notifications.some(n => n.is_read)) return;
    if (!window.confirm('Delete all read notifications?')) return;
    try {
      setActionLoading(true);
      try {
        await apiClient.delete('/notifications/clear-read/');
      } catch {
        const readOnes = notifications.filter(n => n.is_read);
        for (const n of readOnes) await apiClient.delete(`/notifications/${n.id}/`);
      }
      setNotifications(prev => prev.filter(n => !n.is_read));
    } catch (err) { console.error('Failed to clear:', err); }
    finally { setActionLoading(false); }
  };

  const getCategory = (item) => {
    const type  = (item.notification_type || '').toUpperCase();
    const title = (item.title   || '').toUpperCase();
    const msg   = (item.message || '').toUpperCase();
    if (type.includes('INVOICE') || type.includes('BILLING') || title.includes('INVOICE') || title.includes('PAYMENT') || msg.includes('₹')) return 'BILLING';
    if (type.includes('BOOKING') || type.includes('SERVICE') || title.includes('BOOKING') || title.includes('APPOINTMENT')) return 'BOOKING';
    if (type.includes('MAINTENANCE') || type.includes('ALERT') || title.includes('ALERT') || msg.includes('OVERDUE')) return 'MAINTENANCE';
    return 'SYSTEM';
  };

  const handleNotificationAction = (item) => {
    if (!item.is_read) markAsRead(item.id);
    const cat = getCategory(item);
    if (cat === 'BILLING') navigate('/invoices');
    else if (cat === 'BOOKING') navigate(user?.role === 'SERVICE_CENTER' ? '/service-center/bookings' : '/dashboard');
    else if (cat === 'MAINTENANCE') navigate('/vehicles');
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter(item => {
      if (activeTab === 'UNREAD'      && item.is_read)                      return false;
      if (activeTab === 'BOOKING'     && getCategory(item) !== 'BOOKING')   return false;
      if (activeTab === 'BILLING'     && getCategory(item) !== 'BILLING')   return false;
      if (activeTab === 'MAINTENANCE' && getCategory(item) !== 'MAINTENANCE') return false;
      if (activeTab === 'SYSTEM'      && getCategory(item) !== 'SYSTEM')    return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (item.title || '').toLowerCase().includes(q) ||
               (item.message || '').toLowerCase().includes(q) ||
               (item.notification_type || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [notifications, activeTab, searchQuery]);

  const counts = useMemo(() => ({
    total:       notifications.length,
    unread:      notifications.filter(n => !n.is_read).length,
    booking:     notifications.filter(n => getCategory(n) === 'BOOKING').length,
    billing:     notifications.filter(n => getCategory(n) === 'BILLING').length,
    maintenance: notifications.filter(n => getCategory(n) === 'MAINTENANCE').length,
  }), [notifications]);

  const renderTypeDetails = (item) => {
    const cat = getCategory(item);
    switch (cat) {
      case 'BILLING':
        return { icon: <FileText size={17} />, label: 'Billing & Invoices', accent: C.neon, accentDim: C.neonDim, accentBorder: C.neonBorder, actionLabel: 'View Invoice' };
      case 'BOOKING':
        return { icon: <Calendar size={17} />, label: 'Service & Booking', accent: C.blue, accentDim: C.blueDim, accentBorder: 'rgba(56,189,248,0.3)', actionLabel: user?.role === 'SERVICE_CENTER' ? 'View Job Queue' : 'View Booking' };
      case 'MAINTENANCE':
        return { icon: <AlertTriangle size={17} />, label: 'Health & Alert', accent: C.amber, accentDim: C.amberDim, accentBorder: 'rgba(245,158,11,0.3)', actionLabel: 'View Vehicles' };
      default:
        return { icon: <Info size={17} />, label: 'System Notification', accent: C.muted, accentDim: 'rgba(142,158,170,0.12)', accentBorder: 'rgba(142,158,170,0.25)', actionLabel: null };
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true,
      });
    } catch { return dateString; }
  };

  /* ─── Tab definitions ─── */
  const tabs = [
    { key: 'ALL',         label: `All`,           count: counts.total,       accent: C.neon   },
    { key: 'UNREAD',      label: `Unread`,         count: counts.unread,      accent: C.red    },
    { key: 'BOOKING',     label: `Bookings`,       count: counts.booking,     accent: C.blue   },
    { key: 'BILLING',     label: `Invoices`,       count: counts.billing,     accent: C.neon   },
    { key: 'MAINTENANCE', label: `Maintenance`,    count: counts.maintenance, accent: C.amber, hide: counts.maintenance === 0 },
    { key: 'SYSTEM',      label: `System`,         count: null,               accent: C.muted  },
  ].filter(t => !t.hide);

  return (
    <div style={{ background: C.bg, minHeight: 'calc(100vh - 68px)', fontFamily: "'Inter', sans-serif" }}>

      {/* ── HERO HEADER ──────────────────────────────── */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: `linear-gradient(135deg, ${C.surface} 0%, #071822 60%, #040C10 100%)`,
          borderBottom: `1px solid ${C.neonBorder}`,
          padding: '2.5rem 2rem 2rem',
        }}
      >
        {/* Neon glow blobs */}
        <div style={{ position:'absolute', top:'-60px', right:'8%', width:'340px', height:'340px', borderRadius:'50%', background:'radial-gradient(circle, rgba(0,245,160,0.07) 0%, transparent 70%)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', bottom:'-40px', left:'2%', width:'220px', height:'220px', borderRadius:'50%', background:'radial-gradient(circle, rgba(0,245,160,0.05) 0%, transparent 70%)', pointerEvents:'none' }} />

        <div style={{ maxWidth: '1100px', margin: '0 auto', position: 'relative' }}>
          <div style={{ display:'flex', flexWrap:'wrap', justifyContent:'space-between', alignItems:'center', gap:'1.25rem' }}>

            {/* Title block */}
            <div style={{ display:'flex', alignItems:'center', gap:'18px' }}>
              <div style={{
                width:'56px', height:'56px', borderRadius:'16px',
                background:'linear-gradient(135deg, #00F5A0 0%, #00C97A 100%)',
                display:'flex', alignItems:'center', justifyContent:'center',
                color:'#070D12', flexShrink:0,
                boxShadow:'0 0 24px rgba(0,245,160,0.4)',
              }}>
                <Bell size={26} />
              </div>
              <div>
                <h1 style={{ fontFamily:"'Outfit', sans-serif", fontSize:'1.9rem', fontWeight:800, color:'#ffffff', margin:0, lineHeight:1.1 }}>
                  Notifications <span style={{ color: C.neon }}>&amp; Alerts</span>
                </h1>
                <p style={{ color: C.muted, fontSize:'0.85rem', margin:'6px 0 0' }}>
                  Real-time updates — service appointments, invoices &amp; vehicle telemetry
                </p>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display:'flex', gap:'0.6rem', alignItems:'center', flexWrap:'wrap' }}>
              <button
                type="button"
                onClick={fetchNotifications}
                disabled={loading}
                style={{
                  background: 'rgba(0,245,160,0.08)', border: `1px solid ${C.neonBorder}`,
                  color: C.neon, borderRadius:'10px', padding:'0.55rem 1rem',
                  fontSize:'0.82rem', fontWeight:600, cursor:'pointer',
                  display:'inline-flex', alignItems:'center', gap:'6px',
                  transition:'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,245,160,0.16)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,245,160,0.08)'; }}
              >
                <RefreshCw size={14} className={loading ? 'spin' : ''} />
                Refresh
              </button>

              {counts.unread > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  disabled={actionLoading}
                  style={{
                    background:'linear-gradient(135deg, #00F5A0, #00C97A)',
                    border:'none', color:'#070D12', borderRadius:'10px',
                    padding:'0.55rem 1rem', fontSize:'0.82rem', fontWeight:700,
                    cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'6px',
                    boxShadow:'0 0 16px rgba(0,245,160,0.3)',
                  }}
                >
                  <CheckCheck size={15} />
                  Mark All Read ({counts.unread})
                </button>
              )}

              {notifications.some(n => n.is_read) && (
                <button
                  type="button"
                  onClick={clearAllRead}
                  disabled={actionLoading}
                  style={{
                    background: C.redDim, border:`1px solid rgba(239,68,68,0.3)`,
                    color: C.red, borderRadius:'10px', padding:'0.55rem 1rem',
                    fontSize:'0.82rem', fontWeight:600, cursor:'pointer',
                    display:'inline-flex', alignItems:'center', gap:'6px',
                  }}
                >
                  <Trash2 size={14} />
                  Clear Read
                </button>
              )}
            </div>
          </div>

          {/* Summary stats */}
          {notifications.length > 0 && (
            <div style={{ display:'flex', gap:'1rem', marginTop:'1.5rem', flexWrap:'wrap' }}>
              {[
                { label:'Total', val: counts.total,       icon:<Bell size={13} />, color: C.neon  },
                { label:'Unread', val: counts.unread,     icon:<Zap size={13} />,  color: C.red   },
                { label:'Bookings', val: counts.booking,  icon:<Calendar size={13} />, color: C.blue  },
                { label:'Invoices', val: counts.billing,  icon:<FileText size={13} />, color: C.neon  },
              ].map(stat => (
                <div key={stat.label} style={{
                  display:'flex', alignItems:'center', gap:'8px',
                  background:'rgba(0,245,160,0.05)', border:`1px solid ${C.border}`,
                  borderRadius:'10px', padding:'0.45rem 0.85rem',
                }}>
                  <span style={{ color: stat.color }}>{stat.icon}</span>
                  <span style={{ fontFamily:"'Outfit',sans-serif", fontSize:'1rem', fontWeight:700, color:'#fff' }}>{stat.val}</span>
                  <span style={{ fontSize:'0.75rem', color: C.muted }}>{stat.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── MAIN CONTENT ─────────────────────────────── */}
      <div style={{ maxWidth:'1100px', margin:'0 auto', padding:'2rem 1.5rem 4rem' }}>

        {/* Filter bar */}
        <div style={{
          background: C.card, borderRadius:'14px', border:`1px solid ${C.border}`,
          padding:'0.8rem 1rem', marginBottom:'1.5rem',
          display:'flex', flexWrap:'wrap', alignItems:'center',
          justifyContent:'space-between', gap:'0.75rem',
        }}>
          {/* Tabs */}
          <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem' }}>
            {tabs.map(tab => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    background: active ? tab.accent : 'transparent',
                    color: active ? '#070D12' : C.muted,
                    border: active ? 'none' : `1px solid ${C.border}`,
                    borderRadius:'8px',
                    padding:'0.4rem 0.9rem',
                    fontSize:'0.8rem', fontWeight: active ? 700 : 500,
                    cursor:'pointer', transition:'all 0.18s',
                    display:'inline-flex', alignItems:'center', gap:'5px',
                  }}
                >
                  {tab.label}
                  {tab.count !== null && (
                    <span style={{
                      background: active ? 'rgba(7,13,18,0.25)' : C.neonDim,
                      color: active ? '#070D12' : tab.accent,
                      borderRadius:'6px', padding:'1px 6px', fontSize:'0.72rem', fontWeight:700,
                    }}>{tab.count}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div style={{ position:'relative', minWidth:'200px', flex:'1 1 auto', maxWidth:'300px' }}>
            <Search size={14} style={{ position:'absolute', left:'10px', top:'50%', transform:'translateY(-50%)', color: C.textDim }} />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width:'100%', padding:'0.45rem 0.75rem 0.45rem 2.1rem',
                borderRadius:'8px', border:`1px solid ${C.border}`,
                background:'rgba(0,245,160,0.04)', color: C.text,
                fontSize:'0.82rem', outline:'none',
                boxSizing:'border-box',
              }}
            />
          </div>
        </div>

        {/* Notifications list */}
        {loading ? (
          <div style={{ textAlign:'center', padding:'5rem 1rem' }}>
            <div className="spin" style={{ display:'inline-block', width:'36px', height:'36px', border:`3px solid ${C.border}`, borderTopColor: C.neon, borderRadius:'50%' }} />
            <p style={{ marginTop:'1rem', color: C.muted, fontSize:'0.9rem' }}>Loading notifications…</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div style={{
            textAlign:'center', padding:'5rem 1.5rem',
            background: C.card, borderRadius:'18px', border:`1px solid ${C.border}`,
          }}>
            <div style={{
              width:'72px', height:'72px', borderRadius:'50%',
              background:'rgba(0,245,160,0.08)', border:`1px solid ${C.neonBorder}`,
              display:'inline-flex', alignItems:'center', justifyContent:'center',
              color: C.neon, marginBottom:'1.25rem',
            }}>
              <Bell size={30} />
            </div>
            <h3 style={{ fontFamily:"'Outfit',sans-serif", fontSize:'1.2rem', fontWeight:700, color:'#fff', margin:0 }}>
              {searchQuery ? 'No matching notifications' : 'All caught up! 🎉'}
            </h3>
            <p style={{ color: C.muted, fontSize:'0.86rem', maxWidth:'380px', margin:'0.6rem auto 1.5rem' }}>
              {searchQuery
                ? `No results for "${searchQuery}". Try different keywords.`
                : 'No updates in this category right now.'}
            </p>
            {activeTab !== 'ALL' && (
              <button
                type="button"
                onClick={() => { setActiveTab('ALL'); setSearchQuery(''); }}
                style={{
                  background:'linear-gradient(135deg, #00F5A0, #00C97A)', border:'none',
                  color:'#070D12', borderRadius:'10px', padding:'0.6rem 1.25rem',
                  fontSize:'0.83rem', fontWeight:700, cursor:'pointer',
                }}
              >
                View All Notifications
              </button>
            )}
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
            {filteredNotifications.map(item => {
              const td = renderTypeDetails(item);
              return (
                <div
                  key={item.id}
                  onClick={() => handleNotificationAction(item)}
                  style={{
                    background: item.is_read ? C.card : C.cardHover,
                    borderRadius:'14px',
                    border: item.is_read ? `1px solid ${C.border}` : `1px solid ${td.accentBorder}`,
                    padding:'1.1rem 1.25rem',
                    display:'flex', alignItems:'flex-start', gap:'1rem',
                    position:'relative', cursor:'pointer',
                    transition:'all 0.2s cubic-bezier(0.16,1,0.3,1)',
                    boxShadow: item.is_read ? 'none' : `0 0 20px ${td.accentDim}`,
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = td.accent;
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = `0 8px 28px ${td.accentDim}`;
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = item.is_read ? C.border : td.accentBorder;
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = item.is_read ? 'none' : `0 0 20px ${td.accentDim}`;
                  }}
                >
                  {/* Left unread bar */}
                  {!item.is_read && (
                    <div style={{
                      position:'absolute', left:0, top:'12px', bottom:'12px', width:'3px',
                      borderRadius:'0 3px 3px 0',
                      background:`linear-gradient(180deg, ${td.accent} 0%, transparent 100%)`,
                    }} />
                  )}

                  {/* Icon */}
                  <div style={{
                    width:'42px', height:'42px', borderRadius:'12px', flexShrink:0,
                    background: td.accentDim, border:`1px solid ${td.accentBorder}`,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    color: td.accent,
                  }}>
                    {td.icon}
                  </div>

                  {/* Body */}
                  <div style={{ flex:1, minWidth:0 }}>
                    {/* Badge row */}
                    <div style={{ display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap', marginBottom:'5px' }}>
                      <span style={{
                        fontSize:'0.68rem', fontWeight:700, textTransform:'uppercase',
                        letterSpacing:'0.05em', padding:'2px 8px', borderRadius:'6px',
                        background: td.accentDim, color: td.accent, border:`1px solid ${td.accentBorder}`,
                      }}>
                        {td.label}
                      </span>

                      {!item.is_read && (
                        <span style={{
                          fontSize:'0.65rem', fontWeight:700, padding:'2px 7px', borderRadius:'10px',
                          background: C.redDim, color: C.red,
                        }}>NEW</span>
                      )}

                      <span style={{ fontSize:'0.73rem', color: C.textDim, display:'inline-flex', alignItems:'center', gap:'4px', marginLeft:'auto' }}>
                        <Clock size={11} />
                        {formatDate(item.created_at)}
                      </span>
                    </div>

                    {/* Title */}
                    <h4 style={{
                      margin:'0 0 4px', fontSize:'0.97rem',
                      fontWeight: item.is_read ? 500 : 700,
                      color: item.is_read ? C.muted : '#fff',
                      fontFamily:"'Outfit',sans-serif",
                    }}>
                      {item.title}
                    </h4>

                    {/* Message */}
                    <p style={{ margin:0, fontSize:'0.84rem', color: C.textDim, lineHeight:1.5, wordBreak:'break-word' }}>
                      {item.message}
                    </p>

                    {/* Footer actions */}
                    <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginTop:'0.75rem' }}>
                      {td.actionLabel && (
                        <span style={{ fontSize:'0.76rem', fontWeight:600, color: td.accent, display:'inline-flex', alignItems:'center', gap:'4px' }}>
                          {td.actionLabel} <ExternalLink size={11} />
                        </span>
                      )}

                      {!item.is_read && (
                        <button
                          type="button"
                          onClick={e => markAsRead(item.id, e)}
                          style={{
                            background:'none', border:`1px solid ${C.border}`,
                            color: C.muted, fontSize:'0.73rem', fontWeight:500,
                            cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'4px',
                            padding:'2px 8px', borderRadius:'6px', transition:'all 0.15s',
                          }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = C.neon; e.currentTarget.style.color = C.neon; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.muted; }}
                        >
                          <Check size={12} /> Mark read
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={e => deleteNotification(item.id, e)}
                        style={{
                          background:'none', border:`1px solid transparent`,
                          color: C.textDim, fontSize:'0.73rem',
                          cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'4px',
                          marginLeft:'auto', padding:'2px 8px', borderRadius:'6px', transition:'all 0.15s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)'; e.currentTarget.style.color = C.red; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.color = C.textDim; }}
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Spin keyframe */}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}.spin{animation:spin 0.9s linear infinite}`}</style>
    </div>
  );
};

export default NotificationsPage;
