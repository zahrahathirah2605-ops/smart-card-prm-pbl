import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import PublicNavbar from '../Navbar/PublicNavbar';
import Footer from '../Footer/Footer';
import { getCardById, isUserOwnCard } from '../../utils/cardStorage';
import { ambilKartuBySlug, kirimJanjiTemu } from '../../services/kartuService';
import { useNotification } from '../../context/NotificationContext';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LanguageIcon from '@mui/icons-material/Language';
import BusinessIcon from '@mui/icons-material/Business';
import './JanjiTemu.css';

const JanjiTemu = () => {
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const sumber = searchParams.get('sumber') || 'qr';
  const [card, setCard] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [notRobot, setNotRobot] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);
  const [topToast, setTopToast] = useState(null);
  const [formData, setFormData] = useState({
    namaLengkap: '',
    perusahaan: '',
    jabatan: '',
    email: '',
    telepon: '',
    tanggal: '',
    jam: '',
    tipePertemuan: 'Online',
    alasan: '',
  });

  useEffect(() => {
    let isMounted = true;
    const loadCard = async () => {
      const serviceCard = await ambilKartuBySlug(id);
      if (isMounted) {
        setCard(serviceCard || getCardById(id));
      }
    };
    loadCard();
    return () => { isMounted = false; };
  }, [id]);

  const isSelf = isUserOwnCard(id || card?.id);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const [fieldErrors, setFieldErrors] = useState({});

  const getJakartaTodayYMD = () => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${d}`;
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.namaLengkap.trim()) errors.namaLengkap = 'Full name is required.';
    if (!formData.perusahaan.trim()) errors.perusahaan = 'Company / institution name is required.';
    if (!formData.jabatan.trim()) errors.jabatan = 'Position / role is required.';
    if (!formData.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Please provide a valid email format.';
    }
    if (!formData.telepon.trim()) errors.telepon = 'Phone number is required.';
    if (!formData.tanggal.trim()) errors.tanggal = 'Meeting date is required.';
    if (!formData.jam.trim()) errors.jam = 'Meeting time is required.';
    if (!formData.alasan.trim()) errors.alasan = 'Meeting purpose / agenda is required.';

    if (formData.tanggal.trim()) {
      const todayJakarta = getJakartaTodayYMD();
      if (formData.tanggal.trim() < todayJakarta) {
        errors.tanggal = 'Appointment cannot be scheduled for a past date or time. Please select a future date and time.';
      } else if (formData.jam.trim()) {
        const selectedDt = new Date(`${formData.tanggal.trim()}T${formData.jam.trim().slice(0, 5)}:00+07:00`);
        if (!Number.isNaN(selectedDt.getTime()) && selectedDt.getTime() <= Date.now()) {
          errors.jam = 'Appointment cannot be scheduled for a past date or time. Please select a future date and time.';
        }
      }
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const pastMsg = 'Appointment cannot be scheduled for a past date or time. Please select a future date and time.';
      const hasPastError = errors.tanggal === pastMsg || errors.jam === pastMsg;
      const otherKeys = Object.keys(errors).filter((k) => errors[k] !== pastMsg);

      if (hasPastError && otherKeys.length === 0) {
        showToast(pastMsg, 'error');
      } else {
        showToast('Please fill in all required fields (*) marked in red before submitting your request.', 'error');
      }
      return;
    }

    if (!agreeTerms || !notRobot) {
      showToast('Please check the agreement and "I\'m not a robot" verification box before submitting.', 'warning');
      return;
    }

    setFieldErrors({});

    try {
      const saved = await kirimJanjiTemu({
        ...formData,
        targetNama: card?.namaLengkap || card?.nama || 'Card Owner',
        targetId: card?.id || id,
        sumber
      });

      setSubmittedData(saved);
      setIsSubmitted(true);
      showToast(`Appointment request with ${card?.namaLengkap || card?.nama || 'the card owner'} submitted! Decision will be sent to ${formData.email}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to record your appointment. Please check your details and try again.', 'error');
    }
  };

  return (
    <div className="jt-page">
      {/* If self previewing use Navbar, if external visitor use PublicNavbar without scan action */}
      {isSelf ? <Navbar active="prm" /> : <PublicNavbar active="prm" hideScanAction={true} />}

      {/* Main Container */}
      <main className="jt-main">
        {/* Top Success Notification Banner */}
        {topToast && (
          <div className={`jt-top-toast-banner ${topToast.type === 'error' ? 'error' : ''}`} role="alert">
            <div className="jt-top-toast-content">
              <span className="jt-top-toast-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>{topToast.type === 'error' ? <HighlightOffIcon sx={{ fontSize: 22 }} /> : <CheckCircleOutlineIcon sx={{ fontSize: 22 }} />}</span>
              <div>
                <strong className="jt-top-toast-title">{topToast.title}</strong>
                <p className="jt-top-toast-text">{topToast.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Back Link */}
        <button
          className="jt-back-link"
          onClick={() => navigate(sumber === 'pencarian' ? '/cari' : `/kartu/${card?.slug || id}`, { replace: isSubmitted })}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          {sumber === 'pencarian'
            ? 'Back to Find Staff'
            : `Back to Digital Business Card ${card?.namaLengkap ? `(${card.namaLengkap})` : ''}`}
        </button>

        {/* If user navigates to their own appointment page, inform them */}
        {isSelf && (
          <div style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            color: '#1e40af',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <InfoOutlinedIcon sx={{ fontSize: 22, color: '#1e40af' }} />
            <div>
              <strong>Notice:</strong> This appointment form is intended for external partners scanning your card.
              You are currently previewing how others request appointments with you.
            </div>
          </div>
        )}

        {/* Page Header */}
        <div className="jt-page-header">
          <h1 className="jt-title">Schedule an Appointment</h1>
          <p className="jt-subtitle">
            Connect and propose a meeting with <strong>{card?.namaLengkap || 'the card owner'}</strong> ({card?.instansi || 'Organization'}). Fill out your contact details and desired meeting agenda below.
          </p>
        </div>

        {/* Success Confirmation Card */}
        {isSubmitted ? (
          <div className="jt-success-card">
            <div className="jt-success-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <h2 className="jt-success-title">Appointment Request Submitted!</h2>
            <p className="jt-success-desc">
              Your meeting request for <strong>{card?.namaLengkap}</strong> has been successfully recorded in the PRM system.
              A status notification will be sent to <strong>{formData.email}</strong>.
            </p>

            {submittedData && (
              <div className="submitted-summary-box">
                <div className="summary-row">
                  <span className="summary-label">Reference ID:</span>
                  <span className="summary-val">{submittedData.id}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Requested Schedule:</span>
                  <span className="summary-val">{formData.tanggal} at {formData.jam}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Meeting Format:</span>
                  <span className="summary-val">
                    {formData.tipePertemuan === 'Online' ? 'Online (Virtual Meeting)' : 'Offline (In-Person Meeting)'}
                  </span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Discussion Agenda:</span>
                  <span className="summary-val">{formData.alasan}</span>
                </div>
              </div>
            )}

            <div className="submitted-actions-row">
              <button
                className="jt-success-btn"
                onClick={() => navigate(sumber === 'pencarian' ? '/cari' : `/kartu/${card?.slug || id}`, { replace: true })}
              >
                {sumber === 'pencarian' ? '← Back to Find Staff' : '← Return to Card Profile'}
              </button>
            </div>
          </div>
        ) : (
          <div className="jt-content-grid">
            {/* Left: Info Panel */}
            <div className="jt-info-panel">
              <div className="jt-info-card">
                <div className="jt-info-icon-wrapper">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                </div>
                <h3 className="jt-info-title">Seamless meeting requests.</h3>
                <p className="jt-info-desc">
                  Propose meeting dates directly from this smart business card without requiring a login or account registration.
                </p>
              </div>

              {/* Steps */}
              <div className="jt-steps">
                <div className="jt-step">
                  <div className="jt-step-number">1</div>
                  <div className="jt-step-content">
                    <h4 className="jt-step-title">Submit Details</h4>
                    <p className="jt-step-desc">Fill in your identity, preferred schedule, and meeting objectives.</p>
                  </div>
                </div>
                <div className="jt-step">
                  <div className="jt-step-number">2</div>
                  <div className="jt-step-content">
                    <h4 className="jt-step-title">Partner Review</h4>
                    <p className="jt-step-desc">The card owner receives your request in their PRM system.</p>
                  </div>
                </div>
                <div className="jt-step">
                  <div className="jt-step-number">3</div>
                  <div className="jt-step-content">
                    <h4 className="jt-step-title">Email Notification</h4>
                    <p className="jt-step-desc">Receive confirmation and meeting invites via your email address.</p>
                  </div>
                </div>
              </div>

              <div className="jt-info-note">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <polyline points="9 11 12 14 22 4"></polyline>
                </svg>
                <span>Proposed times are suggestions subject to card owner approval.</span>
              </div>
            </div>

            {/* Right: Form */}
            <div className="jt-form-panel">
              <form onSubmit={handleSubmit} className="jt-form">
                {/* Personal Information */}
                <div className="jt-section">
                  <div className="jt-section-header">
                    <h3 className="jt-section-title">Your Contact Information</h3>
                    <span className="jt-required-note">* Required</span>
                  </div>
                  <p className="jt-section-desc">Provide active credentials so the host can reach back to you.</p>

                  <div className="jt-field-full">
                    <label className="jt-label">Full Name <span className="jt-required">*</span></label>
                    <input
                      type="text"
                      name="namaLengkap"
                      className={`jt-input ${fieldErrors.namaLengkap ? 'jt-input-error' : ''}`}
                      placeholder="Enter your full name"
                      value={formData.namaLengkap}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="jt-field-row">
                    <div className="jt-field">
                      <label className="jt-label">Organization / Company <span className="jt-required">*</span></label>
                      <input
                        type="text"
                        name="perusahaan"
                        className={`jt-input ${fieldErrors.perusahaan ? 'jt-input-error' : ''}`}
                        placeholder="Company or institution name"
                        value={formData.perusahaan}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="jt-field">
                      <label className="jt-label">Job Title / Position <span className="jt-required">*</span></label>
                      <input
                        type="text"
                        name="jabatan"
                        className={`jt-input ${fieldErrors.jabatan ? 'jt-input-error' : ''}`}
                        placeholder="Your current role"
                        value={formData.jabatan}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="jt-field-row">
                    <div className="jt-field">
                      <label className="jt-label">Email Address <span className="jt-required">*</span></label>
                      <input
                        type="email"
                        name="email"
                        className={`jt-input ${fieldErrors.email ? 'jt-input-error' : ''}`}
                        placeholder="name@company.com"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                      <small style={{ display: 'block', marginTop: '0.35rem', fontSize: '0.78rem', color: '#475569' }}>
                        Jawaban (diterima/ditolak) akan dikirim ke email ini.
                      </small>
                    </div>
                    <div className="jt-field">
                      <label className="jt-label">Phone / WhatsApp <span className="jt-required">*</span></label>
                      <input
                        type="tel"
                        name="telepon"
                        className={`jt-input ${fieldErrors.telepon ? 'jt-input-error' : ''}`}
                        placeholder="0812-xxxx-xxxx"
                        value={formData.telepon}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Meeting Details */}
                <div className="jt-section">
                  <h3 className="jt-section-title">Meeting Schedule & Objectives</h3>
                  <p className="jt-section-desc">Select desired date, time, and conversation topic.</p>

                  <div className="jt-field-row">
                    <div className="jt-field">
                      <label className="jt-label">Proposed Date <span className="jt-required">*</span></label>
                      <input
                        type="date"
                        name="tanggal"
                        className={`jt-input ${fieldErrors.tanggal ? 'jt-input-error' : ''}`}
                        min={getJakartaTodayYMD()}
                        value={formData.tanggal}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="jt-field">
                      <label className="jt-label">Proposed Time <span className="jt-required">*</span></label>
                      <input
                        type="time"
                        name="jam"
                        className={`jt-input ${fieldErrors.jam ? 'jt-input-error' : ''}`}
                        value={formData.jam}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="jt-field-full" style={{ marginTop: '0.85rem' }}>
                    <label className="jt-label">Meeting Mode / Format <span className="jt-required">*</span></label>
                    <select
                      name="tipePertemuan"
                      className="jt-input"
                      value={formData.tipePertemuan}
                      onChange={handleChange}
                      required
                      style={{ cursor: 'pointer', background: '#fff' }}
                    >
                      <option value="Online">Online (Google Meet / Zoom)</option>
                      <option value="Offline">Offline (In-Person / On-Campus Meeting)</option>
                    </select>
                  </div>

                  <div className="jt-field-full">
                    <label className="jt-label">Meeting Purpose / Discussion Agenda <span className="jt-required">*</span></label>
                    <textarea
                      name="alasan"
                      className={`jt-textarea ${fieldErrors.alasan ? 'jt-input-error' : ''}`}
                      placeholder="Explain what topics or opportunities you would like to discuss..."
                      rows="4"
                      value={formData.alasan}
                      onChange={handleChange}
                      required
                    ></textarea>
                  </div>
                </div>

                {/* Privacy & Terms */}
                <div className="jt-terms" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <label className="jt-checkbox-label">
                    <input
                      type="checkbox"
                      className="jt-checkbox"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                    />
                    <span className="jt-checkbox-custom"></span>
                    <span className="jt-checkbox-text">
                      I agree that my contact information will only be used for this PRM meeting coordination.
                    </span>
                  </label>

                  {/* TODO: Ganti placeholder ini dengan CAPTCHA asli (misal: reCAPTCHA / Turnstile) saat backend sudah tersedia */}
                  <label className="jt-checkbox-label" style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                    <input
                      type="checkbox"
                      className="jt-checkbox"
                      checked={notRobot}
                      onChange={(e) => setNotRobot(e.target.checked)}
                    />
                    <span className="jt-checkbox-custom"></span>
                    <span className="jt-checkbox-text" style={{ fontWeight: 600, color: '#1e293b' }}>
                      I'm not a robot
                    </span>
                  </label>
                </div>

                {/* Submit Action */}
                <div className="jt-submit-wrapper">
                  <button
                    type="submit"
                    className={`jt-submit-btn ${(!agreeTerms || !notRobot) ? 'jt-submit-disabled' : ''}`}
                    disabled={!agreeTerms || !notRobot}
                  >
                    Submit Appointment Request
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Global Campus Footer */}
      <Footer />
    </div>
  );
};

export default JanjiTemu;