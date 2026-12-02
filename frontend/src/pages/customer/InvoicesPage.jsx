import { useState, useEffect } from 'react';
import apiClient from '../../api/apiClient';
import { FileText, CheckCircle, CreditCard, Clock, ChevronDown, ChevronUp, Printer, ShieldCheck, Lock } from 'lucide-react';
import PaymentGatewayModal from '../../components/PaymentGatewayModal';

const InvoicesPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState(null);

  const fetchInvoices = async () => {
    try {
      const res = await apiClient.get('/invoices/');
      setInvoices(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const handleOpenPayment = (inv) => {
    setPaymentModalInvoice(inv);
  };

  const handlePaymentSuccess = async (invoiceId, paymentData) => {
    await apiClient.post(`/invoices/${invoiceId}/pay/`, paymentData);
    fetchInvoices();
  };

  return (
    <div className="container fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices & Billing</h1>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading billing data...</p>
      ) : invoices.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <FileText size={48} style={{ color: 'var(--text-dim)', marginBottom: '1rem' }} />
          <h3>No invoices generated yet</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            When a service center completes work on your vehicle, your itemized invoice will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {invoices.map((inv) => {
            const isExpanded = expandedId === inv.id;
            return (
              <div key={inv.id} className="glass-card" style={{ transition: 'all 0.2s ease' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <h3 style={{ fontSize: '1.2rem', margin: 0, color: 'var(--color-main-text)' }}>Invoice #{inv.id}</h3>
                      <span className={`badge ${inv.is_paid ? 'badge-success' : 'badge-danger'}`} style={{ padding: '0.25rem 0.65rem' }}>
                        {inv.is_paid ? 'Paid' : 'Payment Due'}
                      </span>
                      {inv.is_paid && inv.payment_method && (
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: 'var(--color-accent-mint)',
                          color: '#065F46',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '9999px',
                        }}>
                          via {inv.payment_method}
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem', margin: '0.35rem 0 0 0' }}>
                      Workshop: <strong style={{ color: 'var(--color-deep-teal)' }}>{inv.service_center_name}</strong> • Vehicle: {inv.vehicle_info}
                    </p>
                    {inv.is_paid && inv.transaction_id && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-secondary-text)', marginTop: '0.25rem' }}>
                        Transaction ID: <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-main-text)' }}>{inv.transaction_id}</span>
                        {inv.payment_date && ` • ${new Date(inv.payment_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Outfit', color: 'var(--color-deep-teal)' }}>
                        ₹{inv.total_amount}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-secondary-text)' }}>
                        Labor: ₹{inv.service_charges} | Parts: ₹{inv.parts_cost} | GST: ₹{inv.tax_amount}
                      </div>
                    </div>

                    {!inv.is_paid ? (
                      <button
                        type="button"
                        onClick={() => handleOpenPayment(inv)}
                        className="btn btn-primary"
                        style={{
                          background: 'var(--color-primary-emerald)',
                          boxShadow: '0 4px 14px rgba(13, 148, 136, 0.35)',
                          borderRadius: '10px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                        }}
                      >
                        <Lock size={14} />
                        <CreditCard size={16} /> Pay Online
                      </button>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="badge badge-success" style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}>
                          <CheckCircle size={15} /> Settled
                        </span>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          title="Print / Save Receipt"
                          className="btn btn-secondary btn-sm"
                          style={{ borderRadius: '8px' }}
                        >
                          <Printer size={14} /> Receipt
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : inv.id)}
                      className="btn btn-secondary btn-sm"
                      style={{ borderRadius: '8px' }}
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      {isExpanded ? 'Hide Items' : 'View Breakdown'}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid var(--border-color)' }}>
                    <h4 style={{ fontSize: '0.95rem', marginBottom: '0.75rem', color: 'var(--color-primary-emerald)' }}>Itemized Bill</h4>
                    <div className="table-responsive">
                      <table>
                        <thead>
                          <tr>
                            <th>Type</th>
                            <th>Description</th>
                            <th>Qty</th>
                            <th>Unit Price</th>
                            <th>Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inv.items?.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <span className={`badge ${item.item_type === 'LABOR' ? 'badge-info' : 'badge-warning'}`}>
                                  {item.item_type}
                                </span>
                              </td>
                              <td>{item.description}</td>
                              <td>{item.quantity}</td>
                              <td>₹{item.unit_price}</td>
                              <td style={{ fontWeight: 600 }}>₹{item.total_price}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {inv.notes && (
                      <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--color-page-bg)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        <strong>Service Center Notes:</strong> {inv.notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Demo Payment Gateway Modal */}
      {paymentModalInvoice && (
        <PaymentGatewayModal
          invoice={paymentModalInvoice}
          isOpen={!!paymentModalInvoice}
          onClose={() => setPaymentModalInvoice(null)}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
};

export default InvoicesPage;
