import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';
import {
  Wrench,
  Bell,
  LogOut,
  Car,
  Calendar,
  FileText,
  Shield,
  ChevronDown,
  Building2,
  LayoutDashboard,
  ClipboardList,
} from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const userMenuRef = useRef(null);
  const notificationsRef = useRef(null);
  const clickTimeoutRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  // Close dropdowns on route change
  useEffect(() => {
    setShowNotifications(false);
    setShowUserMenu(false);
  }, [location.pathname]);

  const handleNotificationClick = () => {
    // Disambiguate single click vs double click:
    // If a second click occurs within 220ms, cancel single-click popup toggle
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
      return;
    }

    clickTimeoutRef.current = setTimeout(() => {
      setShowNotifications((prev) => !prev);
      setShowUserMenu(false);
      clickTimeoutRef.current = null;
    }, 220);
  };

  const handleNotificationDoubleClick = (e) => {
    e.preventDefault();
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
    setShowNotifications(false);
    navigate('/notifications');
  };

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowUserMenu(false);
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Fetch notifications for the logged in user
  useEffect(() => {
    if (isAuthenticated) {
      const fetchNotifications = async () => {
        try {
          const res = await apiClient.get('/notifications/');
          setNotifications(res.data);
          const unread = res.data.filter((n) => !n.is_read).length;
          setUnreadCount(unread);
        } catch (err) {
          console.error('Error fetching notifications:', err);
        }
      };
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 15000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const markAllAsRead = async () => {
    try {
      try {
        await apiClient.post('/notifications/mark-all-read/');
      } catch {
        for (const n of notifications.filter((n) => !n.is_read)) {
          await apiClient.patch(`/notifications/${n.id}/`, { is_read: true });
        }
      }
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark notifications read', err);
    }
  };

  const handleLogout = () => {
    setShowUserMenu(false);
    logout();
    navigate('/login');
  };

  // Helper for user display name & initials
  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`.trim()
    : (user?.username || 'User');

  const getInitials = () => {
    if (user?.first_name) {
      const f = user.first_name[0] || '';
      const l = user.last_name ? user.last_name[0] : '';
      return (f + l).toUpperCase() || 'U';
    }
    return (user?.username?.[0] || 'U').toUpperCase();
  };

  const getRoleBadgeInfo = () => {
    switch (user?.role) {
      case 'SERVICE_CENTER':
        return {
          label: 'Service Center',
          avatarClass: 'avatar-service',
          badgeClass: 'badge-role-service',
        };
      case 'ADMIN':
        return {
          label: 'Admin',
          avatarClass: 'avatar-admin',
          badgeClass: 'badge-role-admin',
        };
      case 'CUSTOMER':
      default:
        return {
          label: 'Vehicle Owner',
          avatarClass: 'avatar-customer',
          badgeClass: 'badge-role-customer',
        };
    }
  };

  const roleInfo = getRoleBadgeInfo();

  const getHomeLink = () => {
    if (!isAuthenticated) return '/';
    if (user?.role === 'ADMIN' || user?.is_staff || user?.is_superuser) return '/admin';
    if (user?.role === 'SERVICE_CENTER') return '/service-center';
    return '/dashboard';
  };

  return (
    <nav style={{
      backgroundColor: 'rgba(8, 14, 20, 0.95)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      padding: '0.75rem 1.5rem',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
    }}>
      <div style={{
        maxWidth: '1240px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        {/* Logo */}
        <Link to={getHomeLink()} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', textDecoration: 'none' }}>
          <div style={{
            background: 'linear-gradient(135deg, #00F5A0 0%, #00C878 100%)',
            padding: '0.5rem',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#070D12',
            boxShadow: '0 0 16px rgba(0, 245, 160, 0.45)',
          }}>
            <Wrench size={20} />
          </div>
          <span style={{
            fontFamily: 'Outfit, sans-serif',
            fontSize: '1.35rem',
            fontWeight: 800,
            color: '#00F5A0',
            letterSpacing: '-0.02em',
          }}>
            AutoCare
          </span>
        </Link>

        {/* Navigation Links */}
        {isAuthenticated && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {user?.role === 'CUSTOMER' && (
              <>
                <Link to="/dashboard" className={`nav-link-pill ${isActive('/dashboard') ? 'active' : ''}`}>
                  <LayoutDashboard size={16} />
                  <span>Dashboard</span>
                </Link>
                <Link to="/vehicles" className={`nav-link-pill ${isActive('/vehicles') ? 'active' : ''}`}>
                  <Car size={16} />
                  <span>My Vehicles</span>
                </Link>
                <Link to="/book" className={`nav-link-pill ${isActive('/book') ? 'active' : ''}`}>
                  <Calendar size={16} />
                  <span>Book Service</span>
                </Link>
                <Link to="/invoices" className={`nav-link-pill ${isActive('/invoices') ? 'active' : ''}`}>
                  <FileText size={16} />
                  <span>Invoices</span>
                </Link>
              </>
            )}

            {user?.role === 'SERVICE_CENTER' && (
              <>
                <Link to="/service-center" className={`nav-link-pill ${isActive('/service-center') ? 'active' : ''}`}>
                  <Wrench size={16} />
                  <span>Workshop Dashboard</span>
                </Link>
                <Link to="/service-center/bookings" className={`nav-link-pill ${isActive('/service-center/bookings') ? 'active' : ''}`}>
                  <ClipboardList size={16} />
                  <span>Job Queue</span>
                </Link>
                <Link to="/invoices" className={`nav-link-pill ${isActive('/invoices') ? 'active' : ''}`}>
                  <FileText size={16} />
                  <span>Billing</span>
                </Link>
              </>
            )}

            {user?.role === 'ADMIN' && (
              <>
                <Link to="/admin" className={`nav-link-pill ${isActive('/admin') ? 'active' : ''}`}>
                  <Shield size={16} />
                  <span>Admin Panel</span>
                </Link>
              </>
            )}
          </div>
        )}

        {/* Right Action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {isAuthenticated ? (
            <>
              {/* Notification Bell Dropdown */}
              <div ref={notificationsRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={handleNotificationClick}
                  onDoubleClick={handleNotificationDoubleClick}
                  title="Single click to preview • Double click for full notifications page"
                  style={{
                    background: 'rgba(14, 24, 34, 0.85)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '50%',
                    width: '38px',
                    height: '38px',
                    color: '#94A3B8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'all 0.2s',
                  }}
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: '#00F5A0',
                      borderRadius: '50%',
                      width: '8px',
                      height: '8px',
                      boxShadow: '0 0 8px #00F5A0',
                    }} />
                  )}
                </button>

                {showNotifications && (
                  <div className="nav-notifications-menu" style={{ width: '340px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.92rem', color: '#FFFFFF' }}>Notifications</span>
                        {unreadCount > 0 && (
                          <span style={{
                            background: 'rgba(0, 245, 160, 0.15)',
                            color: '#00F5A0',
                            border: '1px solid rgba(0, 245, 160, 0.3)',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '10px'
                          }}>
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          style={{ background: 'none', border: 'none', color: '#00F5A0', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p style={{ color: '#64748B', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem 0' }}>
                        No notifications yet
                      </p>
                    ) : (
                      <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                        {notifications.slice(0, 6).map((n) => (
                          <div
                            key={n.id}
                            onClick={async () => {
                              if (!n.is_read) {
                                try {
                                  await apiClient.patch(`/notifications/${n.id}/`, { is_read: true });
                                  setNotifications((prev) =>
                                    prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
                                  );
                                  setUnreadCount((prev) => Math.max(0, prev - 1));
                                } catch (e) {
                                  console.error(e);
                                }
                              }
                              setShowNotifications(false);
                              const t = (n.title || '').toUpperCase();
                              const typ = (n.notification_type || '').toUpperCase();
                              if (t.includes('INVOICE') || typ.includes('BILLING')) {
                                navigate('/invoices');
                              } else if (t.includes('BOOKING') || typ.includes('BOOKING')) {
                                navigate(user?.role === 'SERVICE_CENTER' ? '/service-center/bookings' : '/dashboard');
                              } else if (t.includes('MAINTENANCE') || typ.includes('MAINTENANCE')) {
                                navigate('/vehicles');
                              } else {
                                navigate('/notifications');
                              }
                            }}
                            style={{
                              padding: '0.6rem 0.65rem',
                              borderRadius: '8px',
                              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                              cursor: 'pointer',
                              background: n.is_read ? 'transparent' : 'rgba(0, 245, 160, 0.08)',
                              marginBottom: '2px',
                              transition: 'background 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = n.is_read ? 'transparent' : 'rgba(0, 245, 160, 0.08)'; }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                              <div style={{ fontWeight: 600, fontSize: '0.82rem', color: n.is_read ? '#E2E8F0' : '#00F5A0' }}>
                                {n.title}
                              </div>
                              {!n.is_read && (
                                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00F5A0', flexShrink: 0, boxShadow: '0 0 6px #00F5A0' }} />
                              )}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: '#94A3B8', lineHeight: 1.35 }}>
                              {n.message}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Dropdown Footer */}
                    <div
                      style={{
                        paddingTop: '0.7rem',
                        marginTop: '0.5rem',
                        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                        Double-click bell for full page
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifications(false);
                          navigate('/notifications');
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#00F5A0',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          padding: '3px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        <span>View All</span>
                        <span>&rarr;</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Redesigned User Profile with Dropdown Menu */}
              <div ref={userMenuRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(!showUserMenu);
                    setShowNotifications(false);
                  }}
                  className={`nav-user-trigger ${showUserMenu ? 'active' : ''}`}
                  title="Open user menu"
                  aria-expanded={showUserMenu}
                >
                  {/* Avatar with Initials */}
                  <div className={`nav-user-avatar ${roleInfo.avatarClass}`}>
                    {getInitials()}
                  </div>

                  {/* Name and Role text stack */}
                  <div className="nav-user-info">
                    <span className="nav-user-name">
                      {displayName}
                    </span>
                    <span className={`nav-user-role-badge ${roleInfo.badgeClass}`}>
                      {roleInfo.label}
                    </span>
                  </div>

                  {/* Dropdown Chevron */}
                  <ChevronDown size={14} className={`nav-user-chevron ${showUserMenu ? 'open' : ''}`} />
                </button>

                {/* Dropdown Menu Popup */}
                {showUserMenu && (
                  <div className="nav-dropdown-menu">
                    {/* Dropdown Header Card */}
                    <div className="nav-dropdown-header">
                      <div className="nav-dropdown-header-top">
                        <div className={`nav-dropdown-avatar-lg ${roleInfo.avatarClass}`}>
                          {getInitials()}
                        </div>
                        <div style={{ overflow: 'hidden' }}>
                          <div className="nav-dropdown-header-name">
                            {displayName}
                          </div>
                          <div className="nav-dropdown-header-email" title={user?.email}>
                            {user?.email || 'Active User'}
                          </div>
                        </div>
                      </div>

                      {/* Workshop Name if Service Center */}
                      {user?.role === 'SERVICE_CENTER' && user?.service_center?.name && (
                        <div className="nav-dropdown-workshop-badge" title={user.service_center.name}>
                          <Building2 size={13} style={{ flexShrink: 0 }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {user.service_center.name}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Dropdown Navigation Actions */}
                    <div className="nav-dropdown-body">
                      {user?.role === 'CUSTOMER' && (
                        <>
                          <Link
                            to="/dashboard"
                            className="nav-dropdown-item"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <LayoutDashboard size={15} style={{ color: 'var(--primary)' }} />
                            <span>Dashboard</span>
                          </Link>
                          <Link
                            to="/vehicles"
                            className="nav-dropdown-item"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <Car size={15} style={{ color: 'var(--accent-cyan)' }} />
                            <span>My Vehicles</span>
                          </Link>
                          <Link
                            to="/book"
                            className="nav-dropdown-item"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <Calendar size={15} style={{ color: 'var(--accent-amber)' }} />
                            <span>Book Service</span>
                          </Link>
                          <Link
                            to="/invoices"
                            className="nav-dropdown-item"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <FileText size={15} style={{ color: 'var(--accent-green)' }} />
                            <span>Invoices & Receipts</span>
                          </Link>
                        </>
                      )}

                      {user?.role === 'SERVICE_CENTER' && null}

                      {user?.role === 'ADMIN' && (
                        <Link
                          to="/admin"
                          className="nav-dropdown-item"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <Shield size={15} style={{ color: 'var(--accent-amber)' }} />
                          <span>Admin Panel</span>
                        </Link>
                      )}

                      {/* Full Notifications Link (Customer only) */}
                      {user?.role !== 'SERVICE_CENTER' && (
                        <>
                          <div className="nav-dropdown-divider" />
                          <Link
                            to="/notifications"
                            className="nav-dropdown-item"
                            onClick={() => setShowUserMenu(false)}
                          >
                            <Bell size={15} style={{ color: '#0D9488' }} />
                            <span>All Notifications</span>
                            {unreadCount > 0 && (
                              <span
                                style={{
                                  marginLeft: 'auto',
                                  background: '#FEE2E2',
                                  color: '#DC2626',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: '10px',
                                }}
                              >
                                {unreadCount}
                              </span>
                            )}
                          </Link>
                        </>
                      )}

                      <div className="nav-dropdown-divider" />

                      {/* Logout Action */}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="nav-dropdown-logout"
                      >
                        <LogOut size={15} />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
