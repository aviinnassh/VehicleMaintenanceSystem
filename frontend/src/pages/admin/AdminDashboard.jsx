import { useState, useEffect } from 'react';
import apiClient from '../../api/apiClient';
import { Shield, CheckCircle, XCircle, Wrench, Car, Users, Calendar } from 'lucide-react';

const AdminDashboard = () => {
  const [serviceCenters, setServiceCenters] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [scRes, rRes] = await Promise.all([
        apiClient.get('/service-centers/'),
        apiClient.get('/maintenance/rules/'),
      ]);
      setServiceCenters(scRes.data);
      setRules(rRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleVerify = async (centerId) => {
    try {
      await apiClient.post(`/service-centers/${centerId}/toggle_verify/`);
      loadData();
    } catch (err) {
      console.error(err);
      alert('Verification update failed.');
    }
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Shield size={28} style={{ color: 'var(--primary)' }} /> Administrator Portal
          </h1>
          <p className="page-subtitle">Verify service centers and manage predictive maintenance rules</p>
        </div>
      </div>

      {/* Service Centers Management */}
      <div className="glass-card" style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem' }}>Registered Service Centers</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Approve and verify workshops before they can receive customer bookings
            </p>
          </div>
          <span className="badge badge-info">{serviceCenters.length} Centers</span>
        </div>

        {serviceCenters.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No service centers registered yet.</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Center Name</th>
                  <th>City & Address</th>
                  <th>Contact</th>
                  <th>Current Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {serviceCenters.map((sc) => (
                  <tr key={sc.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sc.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>ID: #{sc.id}</div>
                    </td>
                    <td>
                      <div>{sc.city}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{sc.address}</div>
                    </td>
                    <td>
                      <div>{sc.phone}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{sc.email}</div>
                    </td>
                    <td>
                      <span className={`badge ${sc.is_verified ? 'badge-success' : 'badge-warning'}`}>
                        {sc.is_verified ? 'Verified' : 'Pending Verification'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggleVerify(sc.id)}
                        className={`btn btn-sm ${sc.is_verified ? 'btn-secondary' : 'btn-primary'}`}
                      >
                        {sc.is_verified ? (
                          <>
                            <XCircle size={14} /> Revoke Verification
                          </>
                        ) : (
                          <>
                            <CheckCircle size={14} /> Approve & Verify
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Maintenance Rules Engine Configuration */}
      <div className="glass-card">
        <h2 style={{ fontSize: '1.3rem', marginBottom: '0.5rem' }}>Predictive Maintenance Engine Rules</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          Active rules that trigger automated service recommendations for customer vehicles
        </p>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Service Name</th>
                <th>Distance Interval</th>
                <th>Time Interval</th>
                <th>Rule Description</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{r.service_type}</td>
                  <td>
                    <span className="badge badge-info">Every {r.mileage_interval} km</span>
                  </td>
                  <td>
                    <span className="badge badge-info">Every {r.time_interval_months} months</span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{r.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
