import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ShieldCheck,
  CreditCard,
  QrCode,
  Wallet,
  CheckCircle2,
  Lock,
  ArrowRight,
  Printer,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Smartphone,
  Sparkles,
  Zap
} from 'lucide-react';

/* ─── Color & Design Tokens (Dark Cyber Theme) ─── */
const C = {
  bg: '#070D12',
  surface: '#0A121A',
  card: '#0D1B26',
  cardHover: '#122433',
  neon: '#00F5A0',
  neonDim: 'rgba(0, 245, 160, 0.12)',
  neonBorder: 'rgba(0, 245, 160, 0.28)',
  neonGlow: 'rgba(0, 245, 160, 0.35)',
  muted: '#8E9EAA',
  text: '#E8F4F0',
  textDim: '#6B8A98',
  red: '#EF4444',
  border: 'rgba(0, 245, 160, 0.16)',
  borderLight: 'rgba(255, 255, 255, 0.08)',
  inputBg: '#081119',
};

const PaymentGatewayModal = ({ invoice, isOpen, onClose, onPaymentSuccess }) => {
  const [activeTab, setActiveTab] = useState('upi'); // 'upi' | 'card' | 'wallet'
  const [step, setStep] = useState('SELECT_METHOD'); // 'SELECT_METHOD' | 'PROCESSING' | 'OTP' | 'SUCCESS'
  const [showSummary, setShowSummary] = useState(false);

  // UPI Form State
  const [upiId, setUpiId] = useState('avi@okhdfcbank');

  // Card Form State
  const [cardNumber, setCardNumber] = useState('4532 8920 3145 9012');
  const [cardHolder, setCardHolder] = useState('Avi Uk');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('841');
  const [cardBrand, setCardBrand] = useState('Visa');

  // Wallet State
  const [selectedWallet, setSelectedWallet] = useState('paytm');

  // Transaction details generated upon checkout
  const [transactionData, setTransactionData] = useState(null);
  const [otpValue, setOtpValue] = useState('841209');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('SELECT_METHOD');
      setErrorMsg('');
      setTransactionData(null);

      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e) => {
        if (e.key === 'Escape' && step !== 'PROCESSING') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, step, onClose]);

  if (!isOpen || !invoice) return null;

  const totalAmount = invoice.total_amount;
  const serviceCenterName = invoice.service_center_name || 'Authorized Service Center';

  const handleCardNumberChange = (e) => {
    let val = e.target.value.replace(/\D/g, '').slice(0, 16);
    let formatted = val.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(formatted);

    if (val.startsWith('4')) setCardBrand('Visa');
    else if (val.startsWith('5')) setCardBrand('Mastercard');
    else if (val.startsWith('6') || val.startsWith('8')) setCardBrand('RuPay');
    else setCardBrand('Card');
  };

  const handleExpiryChange = (e) => {
    let val = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (val.length > 2) {
      val = val.slice(0, 2) + '/' + val.slice(2);
    }
    setCardExpiry(val);
  };

  const handleCvvChange = (e) => {
    let val = e.target.value.replace(/\D/g, '').slice(0, 3);
    setCardCvv(val);
  };

  const initiatePayment = () => {
    setErrorMsg('');
    if (activeTab === 'upi') {
      if (!upiId || !upiId.includes('@')) {
        setErrorMsg('Please enter a valid UPI ID (e.g. name@bank)');
        return;
      }
    } else if (activeTab === 'card') {
      const cleanCard = cardNumber.replace(/\s/g, '');
      if (cleanCard.length < 15) {
        setErrorMsg('Please enter a valid 16-digit card number.');
        return;
      }
      if (!cardExpiry || cardExpiry.length < 5) {
        setErrorMsg('Please enter card expiry (MM/YY).');
        return;
      }
      if (!cardCvv || cardCvv.length < 3) {
        setErrorMsg('Please enter 3-digit CVV.');
        return;
      }
    }

    setStep('PROCESSING');
    setTimeout(() => {
      setStep('OTP');
    }, 1200);
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otpValue || otpValue.length < 6) {
      setErrorMsg('Please enter 6-digit OTP code.');
      return;
    }

    setStep('PROCESSING');

    setTimeout(async () => {
      const generatedTxnId = 'TXN_' + Math.floor(100000000 + Math.random() * 900000000);
      let methodLabel = 'UPI / QR Payment';
      if (activeTab === 'card') methodLabel = `${cardBrand} Card (••${cardNumber.slice(-4)})`;
      else if (activeTab === 'wallet') methodLabel = `${selectedWallet.toUpperCase()} Wallet`;

      const txnInfo = {
        txnId: generatedTxnId,
        method: methodLabel,
        date: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
        amount: totalAmount,
      };

      setTransactionData(txnInfo);
      setStep('SUCCESS');

      if (onPaymentSuccess) {
        try {
          await onPaymentSuccess(generatedTxnId);
        } catch (err) {
          console.error('Error notifying parent of payment success:', err);
        }
      }
    }, 1400);
  };

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2, 6, 9, 0.88)',
        backdropFilter: 'blur(10px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        boxSizing: 'border-box',
        overflowY: 'auto',
        fontFamily: "'Inter', sans-serif",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && step !== 'PROCESSING') {
          onClose();
        }
      }}
    >
      <div
        style={{
          background: C.card,
          width: '100%',
          maxWidth: '740px',
          maxHeight: '92vh',
          borderRadius: '24px',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.85), 0 0 35px rgba(0, 245, 160, 0.1)',
          border: `1px solid ${C.border}`,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          margin: 'auto',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Top Glow */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: '20%',
          right: '20%',
          height: '2px',
          background: `linear-gradient(90deg, transparent, ${C.neon}, transparent)`,
          pointerEvents: 'none',
        }} />

        {/* Top Header Bar */}
        <div style={{
          background: C.surface,
          padding: '1.25rem 1.6rem',
          borderBottom: `1px solid ${C.border}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              background: C.neonDim,
              border: `1px solid ${C.neonBorder}`,
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: C.neon,
              boxShadow: `0 0 12px ${C.neonGlow}`,
            }}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{
                  fontWeight: 800,
                  fontSize: '1.1rem',
                  letterSpacing: '0.02em',
                  fontFamily: "'Outfit', sans-serif",
                  color: '#FFFFFF'
                }}>
                  AutoCare <span style={{ color: C.neon }}>Pay</span>
                </span>
                <span style={{
                  background: 'rgba(0, 245, 160, 0.1)',
                  color: C.neon,
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '10px',
                  border: `1px solid ${C.neonBorder}`,
                  letterSpacing: '0.04em',
                }}>
                  SECURE
                </span>
              </div>
              <p style={{ fontSize: '0.74rem', color: C.textDim, margin: '2px 0 0', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <Lock size={11} style={{ color: C.neon }} /> 256-Bit SSL Encrypted &amp; PCI-DSS Compliant
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={step === 'PROCESSING'}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
              color: C.muted,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#FFFFFF'; e.currentTarget.style.borderColor = C.neon; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = C.muted; e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'; }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Invoice Brief Banner */}
        <div style={{
          background: '#09131C',
          borderBottom: `1px solid ${C.border}`,
          padding: '1rem 1.6rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: C.muted, fontWeight: 700, letterSpacing: '0.05em' }}>
              PAYING TO: <span style={{ color: '#FFFFFF', fontWeight: 700 }}>{serviceCenterName}</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: C.textDim, marginTop: '3px' }}>
              Invoice #{invoice.id} • Vehicle: <strong style={{ color: C.text }}>{invoice.vehicle_info}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.68rem', color: C.muted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Total Payable
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: C.neon, lineHeight: 1.1, fontFamily: "'Outfit', sans-serif" }}>
                ₹{totalAmount}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSummary(!showSummary)}
              style={{
                background: C.neonDim,
                border: `1px solid ${C.neonBorder}`,
                borderRadius: '8px',
                padding: '0.35rem 0.65rem',
                fontSize: '0.75rem',
                color: C.neon,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              {showSummary ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Summary
            </button>
          </div>
        </div>

        {/* Expandable Bill Summary */}
        {showSummary && (
          <div style={{
            background: '#0A1520',
            padding: '0.85rem 1.6rem',
            borderBottom: `1px solid ${C.border}`,
            fontSize: '0.82rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '0.75rem',
          }}>
            <div>
              <span style={{ color: C.muted }}>Labor:</span>{' '}
              <strong style={{ color: '#FFFFFF' }}>₹{invoice.service_charges}</strong>
            </div>
            <div>
              <span style={{ color: C.muted }}>Spare Parts:</span>{' '}
              <strong style={{ color: '#FFFFFF' }}>₹{invoice.parts_cost}</strong>
            </div>
            <div>
              <span style={{ color: C.muted }}>GST ({invoice.tax_rate}%):</span>{' '}
              <strong style={{ color: '#FFFFFF' }}>₹{invoice.tax_amount}</strong>
            </div>
            <div>
              <span style={{ color: C.muted }}>Items Count:</span>{' '}
              <strong style={{ color: C.neon }}>{invoice.items?.length || 0} items</strong>
            </div>
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.12)',
            color: '#F87171',
            padding: '0.75rem 1.6rem',
            fontSize: '0.84rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            borderBottom: '1px solid rgba(239, 68, 68, 0.25)',
          }}>
            <AlertCircle size={16} /> {errorMsg}
          </div>
        )}

        {/* MODAL BODY */}
        <div style={{ padding: '1.6rem', minHeight: '340px', overflowY: 'auto', flex: 1 }}>
          {/* STEP 1: SELECT METHOD */}
          {step === 'SELECT_METHOD' && (
            <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: '1.5rem' }}>
              {/* Payment Methods Navigation (Netbanking Removed) */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                borderRight: `1px solid ${C.border}`,
                paddingRight: '1rem',
              }}>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: C.muted,
                  textTransform: 'uppercase',
                  marginBottom: '0.35rem',
                  letterSpacing: '0.06em'
                }}>
                  Payment Options
                </span>

                {/* 1. UPI */}
                <button
                  type="button"
                  onClick={() => setActiveTab('upi')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    border: activeTab === 'upi' ? `1px solid ${C.neon}` : `1px solid ${C.borderLight}`,
                    background: activeTab === 'upi' ? C.neonDim : 'rgba(255, 255, 255, 0.02)',
                    color: activeTab === 'upi' ? '#FFFFFF' : C.muted,
                    fontWeight: activeTab === 'upi' ? 700 : 500,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    boxShadow: activeTab === 'upi' ? `0 0 15px rgba(0, 245, 160, 0.12)` : 'none',
                  }}
                >
                  <QrCode size={19} style={{ color: activeTab === 'upi' ? C.neon : C.muted }} />
                  <div>
                    <div style={{ color: activeTab === 'upi' ? '#FFFFFF' : C.text }}>UPI / QR Code</div>
                    <div style={{ fontSize: '0.7rem', color: activeTab === 'upi' ? C.neon : C.textDim }}>GPay, PhonePe, Paytm</div>
                  </div>
                </button>

                {/* 2. Card */}
                <button
                  type="button"
                  onClick={() => setActiveTab('card')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    border: activeTab === 'card' ? `1px solid ${C.neon}` : `1px solid ${C.borderLight}`,
                    background: activeTab === 'card' ? C.neonDim : 'rgba(255, 255, 255, 0.02)',
                    color: activeTab === 'card' ? '#FFFFFF' : C.muted,
                    fontWeight: activeTab === 'card' ? 700 : 500,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    boxShadow: activeTab === 'card' ? `0 0 15px rgba(0, 245, 160, 0.12)` : 'none',
                  }}
                >
                  <CreditCard size={19} style={{ color: activeTab === 'card' ? C.neon : C.muted }} />
                  <div>
                    <div style={{ color: activeTab === 'card' ? '#FFFFFF' : C.text }}>Debit / Credit Card</div>
                    <div style={{ fontSize: '0.7rem', color: activeTab === 'card' ? C.neon : C.textDim }}>Visa, RuPay, MC</div>
                  </div>
                </button>

                {/* 3. Wallets */}
                <button
                  type="button"
                  onClick={() => setActiveTab('wallet')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    border: activeTab === 'wallet' ? `1px solid ${C.neon}` : `1px solid ${C.borderLight}`,
                    background: activeTab === 'wallet' ? C.neonDim : 'rgba(255, 255, 255, 0.02)',
                    color: activeTab === 'wallet' ? '#FFFFFF' : C.muted,
                    fontWeight: activeTab === 'wallet' ? 700 : 500,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    boxShadow: activeTab === 'wallet' ? `0 0 15px rgba(0, 245, 160, 0.12)` : 'none',
                  }}
                >
                  <Wallet size={19} style={{ color: activeTab === 'wallet' ? C.neon : C.muted }} />
                  <div>
                    <div style={{ color: activeTab === 'wallet' ? '#FFFFFF' : C.text }}>Wallets</div>
                    <div style={{ fontSize: '0.7rem', color: activeTab === 'wallet' ? C.neon : C.textDim }}>Paytm, PhonePe</div>
                  </div>
                </button>

                <div style={{
                  marginTop: 'auto',
                  paddingTop: '1rem',
                  borderTop: `1px solid ${C.borderLight}`,
                  fontSize: '0.72rem',
                  color: C.textDim,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}>
                  <Lock size={12} style={{ color: C.neon }} /> Fast &amp; secure checkout
                </div>
              </div>

              {/* Payment Method Details Panel */}
              <div>
                {/* TAB 1: UPI / QR CODE */}
                {activeTab === 'upi' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
                      <h4 style={{ margin: 0, fontSize: '1.05rem', color: '#FFFFFF', fontWeight: 700 }}>
                        Instant UPI Payment
                      </h4>
                      <span style={{
                        fontSize: '0.72rem',
                        color: C.neon,
                        fontWeight: 700,
                        background: C.neonDim,
                        border: `1px solid ${C.neonBorder}`,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}>
                        <Zap size={11} fill={C.neon} /> Zero Convenience Fee
                      </span>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '140px 1fr',
                      gap: '1.35rem',
                      alignItems: 'center',
                      background: '#09131D',
                      padding: '1.25rem',
                      borderRadius: '16px',
                      border: `1px solid ${C.border}`,
                      marginBottom: '1.25rem',
                    }}>
                      {/* Realistic High-Tech Dark QR Code */}
                      <div style={{
                        background: '#060B10',
                        padding: '0.75rem',
                        borderRadius: '12px',
                        border: `1px solid ${C.neonBorder}`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        boxShadow: `0 0 20px rgba(0, 245, 160, 0.15)`,
                        position: 'relative',
                      }}>
                        <svg viewBox="0 0 100 100" width="105" height="105">
                          <rect width="100" height="100" fill="#060B10" rx="8" />
                          {/* Corner Squares */}
                          <rect x="6" y="6" width="26" height="26" rx="4" fill="#00F5A0" />
                          <rect x="10" y="10" width="18" height="18" rx="2" fill="#060B10" />
                          <rect x="14" y="14" width="10" height="10" fill="#00F5A0" />

                          <rect x="68" y="6" width="26" height="26" rx="4" fill="#00F5A0" />
                          <rect x="72" y="10" width="18" height="18" rx="2" fill="#060B10" />
                          <rect x="76" y="14" width="10" height="10" fill="#00F5A0" />

                          <rect x="6" y="68" width="26" height="26" rx="4" fill="#00F5A0" />
                          <rect x="10" y="72" width="18" height="18" rx="2" fill="#060B10" />
                          <rect x="14" y="76" width="10" height="10" fill="#00F5A0" />

                          {/* Data Matrix Dots */}
                          <rect x="38" y="8" width="7" height="7" rx="1.5" fill="#E8F4F0" />
                          <rect x="52" y="8" width="7" height="7" rx="1.5" fill="#00F5A0" />
                          <rect x="38" y="22" width="7" height="7" rx="1.5" fill="#00F5A0" />
                          <rect x="42" y="38" width="16" height="7" rx="1.5" fill="#E8F4F0" />
                          <rect x="8" y="42" width="12" height="7" rx="1.5" fill="#E8F4F0" />
                          <rect x="25" y="48" width="7" height="12" rx="1.5" fill="#00F5A0" />
                          <rect x="68" y="42" width="10" height="7" rx="1.5" fill="#00F5A0" />
                          <rect x="83" y="42" width="8" height="14" rx="1.5" fill="#E8F4F0" />
                          <rect x="42" y="62" width="14" height="8" rx="1.5" fill="#00F5A0" />
                          <rect x="64" y="62" width="12" height="7" rx="1.5" fill="#E8F4F0" />
                          <rect x="80" y="68" width="12" height="12" rx="1.5" fill="#00F5A0" />
                          <rect x="46" y="78" width="8" height="14" rx="1.5" fill="#E8F4F0" />
                        </svg>
                        <span style={{
                          fontSize: '0.64rem',
                          fontWeight: 800,
                          color: C.neon,
                          marginTop: '6px',
                          letterSpacing: '0.08em'
                        }}>
                          SCAN TO PAY
                        </span>
                      </div>

                      <div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>
                          Scan with any UPI app on phone
                        </div>
                        <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.65rem', flexWrap: 'wrap' }}>
                          {['Google Pay', 'PhonePe', 'Paytm', 'BHIM UPI'].map((brand) => (
                            <span
                              key={brand}
                              style={{
                                background: 'rgba(255, 255, 255, 0.04)',
                                border: `1px solid ${C.borderLight}`,
                                borderRadius: '6px',
                                padding: '0.25rem 0.55rem',
                                fontSize: '0.74rem',
                                fontWeight: 600,
                                color: C.text,
                              }}
                            >
                              {brand}
                            </span>
                          ))}
                        </div>
                        <p style={{ fontSize: '0.74rem', color: C.muted, marginTop: '0.65rem', margin: 0, lineHeight: 1.4 }}>
                          Point your phone camera to scan, or enter your personal UPI VPA below.
                        </p>
                      </div>
                    </div>

                    <div style={{ marginBottom: '1.25rem' }}>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: C.text, marginBottom: '0.35rem' }}>
                        Enter UPI ID / VPA
                      </label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="username@bank (e.g. 9645318412@upi)"
                        style={{
                          width: '100%',
                          background: C.inputBg,
                          border: `1px solid ${C.border}`,
                          borderRadius: '12px',
                          padding: '0.75rem 1rem',
                          color: '#FFFFFF',
                          fontSize: '0.92rem',
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                        {['avi@okhdfcbank', '9645318412@upi', 'autocare@paytm'].map((demoVpa) => (
                          <button
                            key={demoVpa}
                            type="button"
                            onClick={() => setUpiId(demoVpa)}
                            style={{
                              background: 'transparent',
                              border: `1px dashed ${C.border}`,
                              padding: '0.2rem 0.5rem',
                              borderRadius: '6px',
                              fontSize: '0.72rem',
                              color: C.muted,
                              cursor: 'pointer',
                              transition: 'all 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = C.neon; e.currentTarget.style.borderColor = C.neon; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = C.muted; e.currentTarget.style.borderColor = C.border; }}
                          >
                            + {demoVpa}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={initiatePayment}
                      style={{
                        width: '100%',
                        padding: '0.9rem',
                        fontSize: '1rem',
                        fontWeight: 800,
                        borderRadius: '12px',
                        background: C.neon,
                        color: '#070D12',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        boxShadow: `0 4px 20px ${C.neonGlow}`,
                        transition: 'transform 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                    >
                      Pay ₹{totalAmount} via UPI <ArrowRight size={18} />
                    </button>
                  </div>
                )}

                {/* TAB 2: DEBIT / CREDIT CARD */}
                {activeTab === 'card' && (
                  <div>
                    {/* Realistic Holographic Card Graphic */}
                    <div style={{
                      background: 'linear-gradient(135deg, #0A1E29 0%, #062828 50%, #031317 100%)',
                      border: `1px solid ${C.neonBorder}`,
                      borderRadius: '16px',
                      padding: '1.25rem 1.5rem',
                      color: '#ffffff',
                      boxShadow: '0 12px 30px rgba(0, 0, 0, 0.6), inset 0 0 20px rgba(0, 245, 160, 0.08)',
                      marginBottom: '1.25rem',
                      position: 'relative',
                      overflow: 'hidden',
                    }}>
                      <div style={{
                        position: 'absolute',
                        right: '-20px',
                        top: '-20px',
                        width: '120px',
                        height: '120px',
                        background: 'radial-gradient(circle, rgba(0, 245, 160, 0.18) 0%, transparent 70%)',
                        pointerEvents: 'none',
                      }} />

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <div style={{ width: '32px', height: '22px', background: 'linear-gradient(135deg, #FFD700 0%, #D4AF37 100%)', borderRadius: '4px' }} />
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.neon }}>
                            PLATINUM
                          </span>
                        </div>
                        <span style={{ fontSize: '1.15rem', fontWeight: 800, fontStyle: 'italic', letterSpacing: '0.04em', color: '#FFFFFF' }}>
                          {cardBrand}
                        </span>
                      </div>

                      <div style={{ fontSize: '1.25rem', letterSpacing: '0.18em', fontFamily: 'monospace', fontWeight: 700, marginBottom: '1.1rem', color: '#FFFFFF' }}>
                        {cardNumber || '•••• •••• •••• ••••'}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                        <div>
                          <div style={{ fontSize: '0.62rem', textTransform: 'uppercase', color: C.muted, letterSpacing: '0.06em' }}>CARDHOLDER</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.04em', color: '#FFFFFF' }}>
                            {cardHolder.toUpperCase() || 'AVI UK'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.62rem', textTransform: 'uppercase', color: C.muted, letterSpacing: '0.06em' }}>EXPIRES</div>
                          <div style={{ fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.04em', color: '#FFFFFF' }}>
                            {cardExpiry || 'MM/YY'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Form Inputs */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.text, marginBottom: '0.25rem' }}>
                          Card Number
                        </label>
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={handleCardNumberChange}
                          placeholder="4532 8920 1234 5678"
                          style={{
                            width: '100%',
                            background: C.inputBg,
                            border: `1px solid ${C.border}`,
                            borderRadius: '10px',
                            padding: '0.75rem 1rem',
                            color: '#FFFFFF',
                            fontSize: '0.92rem',
                            outline: 'none',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.65rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.text, marginBottom: '0.25rem' }}>
                            Cardholder Name
                          </label>
                          <input
                            type="text"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            placeholder="Avi Uk"
                            style={{
                              width: '100%',
                              background: C.inputBg,
                              border: `1px solid ${C.border}`,
                              borderRadius: '10px',
                              padding: '0.75rem 1rem',
                              color: '#FFFFFF',
                              fontSize: '0.92rem',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.text, marginBottom: '0.25rem' }}>
                            Expires
                          </label>
                          <input
                            type="text"
                            value={cardExpiry}
                            onChange={handleExpiryChange}
                            placeholder="MM/YY"
                            style={{
                              width: '100%',
                              background: C.inputBg,
                              border: `1px solid ${C.border}`,
                              borderRadius: '10px',
                              padding: '0.75rem 0.5rem',
                              color: '#FFFFFF',
                              fontSize: '0.92rem',
                              textAlign: 'center',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: C.text, marginBottom: '0.25rem' }}>
                            CVV
                          </label>
                          <input
                            type="password"
                            value={cardCvv}
                            onChange={handleCvvChange}
                            placeholder="•••"
                            style={{
                              width: '100%',
                              background: C.inputBg,
                              border: `1px solid ${C.border}`,
                              borderRadius: '10px',
                              padding: '0.75rem 0.5rem',
                              color: '#FFFFFF',
                              fontSize: '0.92rem',
                              textAlign: 'center',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={initiatePayment}
                      style={{
                        width: '100%',
                        padding: '0.9rem',
                        fontSize: '1rem',
                        fontWeight: 800,
                        borderRadius: '12px',
                        background: C.neon,
                        color: '#070D12',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        boxShadow: `0 4px 20px ${C.neonGlow}`,
                      }}
                    >
                      Pay ₹{totalAmount} with {cardBrand} <ArrowRight size={18} />
                    </button>
                  </div>
                )}

                {/* TAB 3: WALLETS */}
                {activeTab === 'wallet' && (
                  <div>
                    <h4 style={{ margin: '0 0 1rem 0', fontSize: '1.05rem', color: '#FFFFFF', fontWeight: 700 }}>
                      Select Digital Wallet
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
                      {[
                        { id: 'paytm', name: 'Paytm Wallet', desc: 'Fast checkout with linked Paytm balance' },
                        { id: 'phonepe', name: 'PhonePe Wallet', desc: 'Link and pay via PhonePe wallet balance' },
                        { id: 'amazon', name: 'Amazon Pay', desc: 'Instant 1-click payment with Amazon balance' },
                      ].map((w) => (
                        <div
                          key={w.id}
                          onClick={() => setSelectedWallet(w.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0.95rem 1.15rem',
                            borderRadius: '12px',
                            border: selectedWallet === w.id ? `1.5px solid ${C.neon}` : `1px solid ${C.borderLight}`,
                            background: selectedWallet === w.id ? C.neonDim : 'rgba(255, 255, 255, 0.02)',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <Wallet size={20} style={{ color: selectedWallet === w.id ? C.neon : C.muted }} />
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#FFFFFF' }}>{w.name}</div>
                              <div style={{ fontSize: '0.72rem', color: C.muted }}>{w.desc}</div>
                            </div>
                          </div>
                          <div style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            border: selectedWallet === w.id ? `2px solid ${C.neon}` : `2px solid ${C.muted}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            {selectedWallet === w.id && (
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: C.neon }} />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={initiatePayment}
                      style={{
                        width: '100%',
                        padding: '0.9rem',
                        fontSize: '1rem',
                        fontWeight: 800,
                        borderRadius: '12px',
                        background: C.neon,
                        color: '#070D12',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        boxShadow: `0 4px 20px ${C.neonGlow}`,
                      }}
                    >
                      Pay ₹{totalAmount} with {selectedWallet.toUpperCase()} <ArrowRight size={18} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: PROCESSING SIMULATION */}
          {step === 'PROCESSING' && (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                border: '4px solid rgba(0, 245, 160, 0.15)',
                borderTopColor: C.neon,
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 1.5rem',
              }} />
              <h3 style={{ fontSize: '1.25rem', color: '#FFFFFF', marginBottom: '0.5rem', fontWeight: 700 }}>
                Contacting Secure Bank Gateway...
              </h3>
              <p style={{ color: C.muted, fontSize: '0.88rem' }}>
                Please do not refresh or close this window while we securely process your payment of ₹{totalAmount}.
              </p>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                marginTop: '1.25rem',
                background: C.neonDim,
                border: `1px solid ${C.neonBorder}`,
                padding: '0.4rem 0.85rem',
                borderRadius: '9999px',
                fontSize: '0.75rem',
                color: C.neon
              }}>
                <Lock size={12} /> 256-Bit SSL Handshake Active
              </div>
            </div>
          )}

          {/* STEP 3: OTP 3D-SECURE SIMULATION */}
          {step === 'OTP' && (
            <div style={{ maxWidth: '420px', margin: '0 auto', textAlign: 'center', padding: '1rem 0' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: C.neonDim,
                border: `1px solid ${C.neonBorder}`,
                color: C.neon,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                boxShadow: `0 0 16px ${C.neonGlow}`,
              }}>
                <Smartphone size={26} />
              </div>
              <h3 style={{ fontSize: '1.25rem', color: '#FFFFFF', marginBottom: '0.35rem', fontWeight: 700 }}>
                Bank 3D-Secure Verification
              </h3>
              <p style={{ fontSize: '0.84rem', color: C.muted, marginBottom: '1.5rem', lineHeight: 1.4 }}>
                A 6-digit One Time Password (OTP) was sent to your registered mobile ending in <strong style={{ color: '#FFFFFF' }}>••••8412</strong>.
              </p>

              <form onSubmit={handleOtpSubmit}>
                <div style={{ marginBottom: '1.25rem' }}>
                  <input
                    type="text"
                    value={otpValue}
                    onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    style={{
                      width: '100%',
                      background: C.inputBg,
                      border: `1px solid ${C.neon}`,
                      borderRadius: '12px',
                      padding: '0.85rem 1rem',
                      color: '#FFFFFF',
                      fontSize: '1.6rem',
                      letterSpacing: '0.35em',
                      textAlign: 'center',
                      fontWeight: 800,
                      outline: 'none',
                      boxShadow: `0 0 16px rgba(0, 245, 160, 0.2)`,
                      boxSizing: 'border-box',
                    }}
                    autoFocus
                  />
                  <div style={{ fontSize: '0.74rem', color: C.neon, marginTop: '0.5rem', fontWeight: 600 }}>
                    ⚡ Demo Mode: Pre-filled with test OTP (841209)
                  </div>
                </div>

                <button
                  type="submit"
                  style={{
                    width: '100%',
                    padding: '0.9rem',
                    borderRadius: '12px',
                    fontSize: '1rem',
                    fontWeight: 800,
                    background: C.neon,
                    color: '#070D12',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: `0 4px 20px ${C.neonGlow}`,
                  }}
                >
                  Verify &amp; Complete Payment ₹{totalAmount}
                </button>
              </form>

              <div style={{ marginTop: '1rem', fontSize: '0.78rem', color: C.muted }}>
                Didn't receive code?{' '}
                <button
                  type="button"
                  onClick={() => setOtpValue('841209')}
                  style={{ background: 'none', border: 'none', color: C.neon, fontWeight: 700, cursor: 'pointer' }}
                >
                  Resend OTP
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: SUCCESS CONFIRMATION & RECEIPT */}
          {step === 'SUCCESS' && (
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                background: C.neonDim,
                border: `2px solid ${C.neon}`,
                color: C.neon,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem',
                boxShadow: `0 0 25px ${C.neonGlow}`,
              }}>
                <CheckCircle2 size={44} />
              </div>

              <h2 style={{ fontSize: '1.7rem', color: '#FFFFFF', fontWeight: 800, marginBottom: '0.25rem', fontFamily: "'Outfit', sans-serif" }}>
                Payment Successful!
              </h2>
              <p style={{ color: C.muted, fontSize: '0.92rem', marginBottom: '1.5rem' }}>
                Your payment of <strong style={{ color: C.neon }}>₹{totalAmount}</strong> has been received by {serviceCenterName}.
              </p>

              {/* Digital Payment Receipt Card */}
              <div style={{
                maxWidth: '460px',
                margin: '0 auto 1.5rem',
                background: '#09131C',
                border: `1px solid ${C.border}`,
                borderRadius: '16px',
                padding: '1.35rem',
                textAlign: 'left',
                fontSize: '0.85rem',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: `1px solid ${C.borderLight}`, marginBottom: '0.75rem' }}>
                  <span style={{ color: C.muted }}>Transaction ID</span>
                  <span style={{ fontWeight: 700, fontFamily: 'monospace', color: C.neon }}>
                    {transactionData?.txnId}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: `1px solid ${C.borderLight}`, marginBottom: '0.75rem' }}>
                  <span style={{ color: C.muted }}>Invoice Number</span>
                  <span style={{ fontWeight: 600, color: '#FFFFFF' }}>#{invoice.id}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: `1px solid ${C.borderLight}`, marginBottom: '0.75rem' }}>
                  <span style={{ color: C.muted }}>Payment Method</span>
                  <span style={{ fontWeight: 600, color: C.neon }}>
                    {transactionData?.method}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: `1px solid ${C.borderLight}`, marginBottom: '0.75rem' }}>
                  <span style={{ color: C.muted }}>Date &amp; Time</span>
                  <span style={{ color: C.text }}>{transactionData?.date}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.45rem' }}>
                  <span style={{ fontWeight: 700, color: '#FFFFFF' }}>Amount Paid</span>
                  <span style={{ fontWeight: 800, fontSize: '1.25rem', color: C.neon }}>
                    ₹{totalAmount}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '0.85rem', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    borderRadius: '12px',
                    padding: '0.7rem 1.25rem',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: `1px solid ${C.borderLight}`,
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  <Printer size={16} /> Print Receipt
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    borderRadius: '12px',
                    padding: '0.7rem 1.85rem',
                    background: C.neon,
                    color: '#070D12',
                    border: 'none',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: `0 4px 16px ${C.neonGlow}`,
                  }}
                >
                  Done &amp; Return to Invoices
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PaymentGatewayModal;
