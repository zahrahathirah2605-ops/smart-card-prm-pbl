import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import Footer from '../Footer/Footer';
import DigitalCardBadge from './DigitalCardBadge';
import { exportCardToImage, downloadQRCodeImage } from '../../utils/cardStorage';
import { ambilKartuSayaApi, simpanKartuSayaApi } from '../../services/kartuService';
import { useNotification } from '../../context/NotificationContext';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import './KartuNama.css';

const KartuNama = () => {
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const fileInputRef = useRef(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingQR, setIsExportingQR] = useState(false);
  const [formData, setFormData] = useState({
    namaLengkap: '',
    instansi: '',
    jabatan: '',
    telepon: '',
    email: '',
    instagram: '',
    twitterX: '',
    facebook: '',
    linkedin: '',
    portofolio: '',
    bio: '',
  });

  const [cardId, setCardId] = useState('aprillia-bunga');

  useEffect(() => {
    let isMounted = true;
    ambilKartuSayaApi()
      .then((existing) => {
        if (isMounted && existing) {
          setCardId(existing.slug || existing.id || '');
          setFormData({
            namaLengkap: existing.namaLengkap || '',
            instansi: existing.instansi || '',
            jabatan: existing.jabatan || '',
            telepon: existing.telepon || '',
            email: existing.email || '',
            instagram: existing.instagram || '',
            twitterX: existing.twitterX || '',
            facebook: existing.facebook || '',
            linkedin: existing.linkedin || '',
            portofolio: existing.portofolio || '',
            bio: existing.bio || '',
          });
          if (existing.photoUrl) {
            setPhotoPreview(existing.photoUrl);
          }
        }
      })
      .catch((err) => {
        console.error('Gagal memuat kartu saya:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhotoClick = () => {
    fileInputRef.current?.click();
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Dynamically derive card ID from name so new accounts have unique QR codes
  const computedCardId = (formData.namaLengkap && formData.namaLengkap.trim())
    ? (formData.namaLengkap.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || cardId)
    : cardId;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const saved = await simpanKartuSayaApi({
        ...formData,
        photoUrl: photoPreview || ''
      });
      if (saved?.slug || saved?.id) {
        setCardId(saved.slug || saved.id);
      }
      if (saved?.token) {
        localStorage.setItem('smart_card_token', saved.token);
      }
      if (saved?.email) {
        try {
          const prevUser = JSON.parse(localStorage.getItem('smart_card_logged_user') || '{}');
          localStorage.setItem('smart_card_logged_user', JSON.stringify({ ...prevUser, email: saved.email }));
        } catch {}
      }
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    } catch (err) {
      setSaveError(err.message || 'Failed to save business card.');
      setTimeout(() => setSaveError(''), 4000);
    }
  };

  const currentPreviewCard = {
    ...formData,
    photoUrl: photoPreview || '',
    id: computedCardId
  };

  const cardUrl = `${window.location.origin}/card/${computedCardId}`;

  const handleDownloadImage = async () => {
    setIsExporting(true);
    try {
      await exportCardToImage('edit-card-preview-target', currentPreviewCard, 'png');
    } catch (e) {
      console.error(e);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadQR = async () => {
    setIsExportingQR(true);
    try {
      const ok = await downloadQRCodeImage('#edit-card-preview-target .card-qr-frame', computedCardId || 'smart-card');
      if (ok) {
        showToast('QR Code PNG downloaded successfully!', 'success');
      } else {
        showToast('QR Code is not ready yet. Please wait and try again.', 'error');
      }
    } catch (e) {
      console.error(e);
      showToast('Failed to download QR Code.', 'error');
    } finally {
      setIsExportingQR(false);
    }
  };

  return (
    <div className="kartu-nama-page">
      {/* Unified Consistent Navbar */}
      <Navbar active="card" />

      {/* Main Content */}
      <main className="kn-main">
        {/* Real-time Digital Card Preview on Top */}
        <div className="kn-top-preview-section">
          <div className="preview-back-row">
            <button
              type="button"
              className="btn-back-home-top"
              onClick={() => navigate('/home')}
            >
              ← Back to Home
            </button>
          </div>

          <div className="preview-header-meta">
            <div>
              <h2 className="kn-section-title">Live Digital Card Preview</h2>
              <p className="kn-section-subtitle">Real-time appearance as partners will see when scanning your QR code</p>
            </div>
          </div>

          <div className="preview-split-layout">
            <div className="live-card-wrapper">
              <DigitalCardBadge
                card={currentPreviewCard}
                qrUrl={cardUrl}
                elementId="edit-card-preview-target"
              />
            </div>

            <aside className="card-actions-panel" aria-label="Card Actions and QR Code">
              <div className="card-actions-panel-header">
                <h3 className="card-actions-panel-title">Card Actions &amp; QR Code</h3>
                <p className="card-actions-panel-desc">
                  Download the standalone QR Code to share, or save the full business card as a PNG image.
                </p>
              </div>
              <div className="card-actions-stack">
                <button
                  type="button"
                  className="btn-download-qr-top btn-action-full"
                  onClick={handleDownloadQR}
                  disabled={isExportingQR}
                  title="Download QR Code only as high resolution PNG image"
                >
                  {isExportingQR ? (
                    <>
                      <HourglassEmptyIcon sx={{ fontSize: 18 }} />
                      <span>Downloading...</span>
                    </>
                  ) : (
                    <>
                      <QrCode2Icon sx={{ fontSize: 18 }} />
                      <span>Download QR Code</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn-download-pdf-top btn-action-full"
                  onClick={handleDownloadImage}
                  disabled={isExporting}
                  title="Download this business card as high resolution PNG image"
                >
                  {isExporting ? (
                    <>
                      <HourglassEmptyIcon sx={{ fontSize: 18 }} />
                      <span>Exporting...</span>
                    </>
                  ) : (
                    <>
                      <ImageOutlinedIcon sx={{ fontSize: 18 }} />
                      <span>Download Card Image</span>
                    </>
                  )}
                </button>
              </div>
            </aside>
          </div>
        </div>

        {/* Form and Photo Upload Editor */}
        <div className="kn-content-grid">
          {/* Left: Photo Upload */}
          <div className="kn-photo-section">
            <div className="kn-photo-card">
              <h3 className="kn-photo-title">Profile Photo</h3>
              <p className="kn-photo-desc">Upload a high-resolution portrait for your business card</p>
              
              <div className="kn-photo-preview" onClick={handlePhotoClick}>
                {photoPreview ? (
                  <img src={photoPreview} alt="Preview" className="kn-photo-img" />
                ) : (
                  <div className="kn-photo-placeholder">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      <circle cx="8.5" cy="8.5" r="1.5"></circle>
                      <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                  </div>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoChange}
                accept="image/*"
                style={{ display: 'none' }}
              />
              <button type="button" className="kn-add-photo-btn" onClick={handlePhotoClick}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                {photoPreview ? 'Change Photo' : 'Upload Photo'}
              </button>
              {photoPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoPreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={{
                    marginTop: '0.5rem',
                    padding: '0.45rem 0.9rem',
                    borderRadius: '8px',
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  Cancel / Remove Photo
                </button>
              )}
            </div>
          </div>

          {/* Right: Form Fields */}
          <div className="kn-form-section">
            <h2 className="kn-form-title">Edit Card Credentials</h2>
            <p className="kn-form-subtitle">Update your personal and organizational details</p>

            <form onSubmit={handleSubmit} className="kn-form">
              <div className="kn-form-row">
                <div className="kn-form-group">
                  <label className="kn-label">Full Name *</label>
                  <input
                    type="text"
                    name="namaLengkap"
                    className="kn-input"
                    placeholder="e.g. Aprillia Bunga Lestari"
                    value={formData.namaLengkap}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="kn-form-group">
                  <label className="kn-label">Organization / Company *</label>
                  <input
                    type="text"
                    name="instansi"
                    className="kn-input"
                    placeholder="e.g. Politeknik Negeri Batam"
                    value={formData.instansi}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="kn-form-row">
                <div className="kn-form-group">
                  <label className="kn-label">Position / Job Title *</label>
                  <input
                    type="text"
                    name="jabatan"
                    className="kn-input"
                    placeholder="e.g. Informatics Engineering Student"
                    value={formData.jabatan}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="kn-form-group">
                  <label className="kn-label">Phone / WhatsApp *</label>
                  <input
                    type="text"
                    name="telepon"
                    className="kn-input"
                    placeholder="e.g. 0812-3456-7890"
                    value={formData.telepon}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="kn-form-row">
                <div className="kn-form-group" style={{ width: '100%' }}>
                  <label className="kn-label">Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    className="kn-input"
                    placeholder="e.g. bungaa.123@gmail.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="kn-form-row">
                <div className="kn-form-group">
                  <label className="kn-label">Instagram Username</label>
                  <input
                    type="text"
                    name="instagram"
                    className="kn-input"
                    placeholder="e.g. aprilliabunga (Optional)"
                    value={formData.instagram}
                    onChange={handleChange}
                  />
                </div>
                <div className="kn-form-group">
                  <label className="kn-label">X / Twitter Username</label>
                  <input
                    type="text"
                    name="twitterX"
                    className="kn-input"
                    placeholder="e.g. @aprilliabunga (Optional)"
                    value={formData.twitterX}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="kn-form-row">
                <div className="kn-form-group">
                  <label className="kn-label">Facebook Profile / Username</label>
                  <input
                    type="text"
                    name="facebook"
                    className="kn-input"
                    placeholder="e.g. aprillia.bunga.lestari (Optional)"
                    value={formData.facebook}
                    onChange={handleChange}
                  />
                </div>
                <div className="kn-form-group">
                  <label className="kn-label">LinkedIn Handle / Profile</label>
                  <input
                    type="text"
                    name="linkedin"
                    className="kn-input"
                    placeholder="e.g. aprillia-bunga-lestari (Optional)"
                    value={formData.linkedin}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="kn-form-row">
                <div className="kn-form-group" style={{ width: '100%' }}>
                  <label className="kn-label">Portfolio / Website URL</label>
                  <input
                    type="text"
                    name="portofolio"
                    className="kn-input"
                    placeholder="e.g. https://github.com/aprilliabunga (Optional)"
                    value={formData.portofolio}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="kn-form-group">
                <label className="kn-label">Bio / Profile Summary</label>
                <textarea
                  name="bio"
                  className="kn-input"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  placeholder="Short bio or description displayed on your card..."
                  value={formData.bio}
                  onChange={handleChange}
                ></textarea>
              </div>

              {saveSuccess && (
                <div className="save-success-banner" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircleOutlineIcon sx={{ fontSize: 20 }} />
                  <span>Business card updated successfully! Changes are live on your QR Code and Digital Badge.</span>
                </div>
              )}

              <div className="kn-submit-wrapper">
                <button type="submit" className="kn-submit-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <SaveIcon sx={{ fontSize: 18 }} />
                  <span>Save Card Changes</span>
                </button>
              </div>
              {saveSuccess && (
            <div style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', borderRadius: '10px', background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', fontWeight: 600, fontSize: '0.9rem' }}>
              Business card changes saved successfully!
            </div>
          )}
          {saveError && (
            <div style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', borderRadius: '10px', background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', fontWeight: 600, fontSize: '0.9rem' }}>
              {saveError}
            </div>
          )}
        </form>
          </div>
        </div>
      </main>

      {/* Global Campus Footer */}
      <Footer />
    </div>
  );
};

export default KartuNama;