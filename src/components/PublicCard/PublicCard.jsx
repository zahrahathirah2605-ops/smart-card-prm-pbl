import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import PublicNavbar from '../Navbar/PublicNavbar';
import AdminNavbar from '../Admin/AdminNavbar';
import Footer from '../Footer/Footer';
import DigitalCardBadge from '../KartuNama/DigitalCardBadge';
import { getCardById, getUserCard, exportCardToImage } from '../../utils/cardStorage';
import { ambilKartuBySlug } from '../../services/kartuService';
import VerifiedIcon from '@mui/icons-material/Verified';
import BusinessIcon from '@mui/icons-material/Business';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import LanguageIcon from '@mui/icons-material/Language';
import WorkIcon from '@mui/icons-material/Work';
import InstagramIcon from '@mui/icons-material/Instagram';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EditIcon from '@mui/icons-material/Edit';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import './PublicCard.css';

const PublicCard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id, slug } = useParams();
  const targetSlugOrId = slug || id;
  const [card, setCard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedSuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const loadCard = async () => {
    setIsLoading(true);
    setNotFound(false);
    setErrorMsg('');
    try {
      const target = slug || id;
      const serviceCard = await ambilKartuBySlug(target);
      if (serviceCard) {
        setCard(serviceCard);
      } else if (id && !slug) {
        const cardData = getCardById(id);
        if (cardData && cardData.id === id) {
          setCard(cardData);
        } else {
          setNotFound(true);
        }
      } else {
        setNotFound(true);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load data, please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCard();
  }, [id, slug]);

  if (isLoading) {
    return (
      <div className="public-card-page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <p>Memuat kartu nama digital...</p>
      </div>
    );
  }

  const isFromAdmin = Boolean(location.state?.from?.includes('/admin'));

  if (errorMsg) {
    return (
      <div className="public-card-page">
        {isFromAdmin ? <AdminNavbar active="aktivitas" /> : <PublicNavbar active="cari" hideScanAction={true} />}
        <div className="card-main-content" style={{ textAlign: 'center', padding: '4rem 1.5rem', maxWidth: '560px', margin: '0 auto' }}>
          <h1 className="page-title" style={{ color: '#dc2626', marginBottom: '0.75rem' }}>Failed to load data, please try again</h1>
          <p className="page-subtitle" style={{ marginBottom: '2rem' }}>{errorMsg}</p>
          <button type="button" className="btn-primary-action" onClick={loadCard}>
            Try Again
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  if (notFound || !card) {
    return (
      <div className="public-card-page">
        {isFromAdmin ? <AdminNavbar active="aktivitas" /> : <PublicNavbar active="cari" hideScanAction={true} />}
        <div className="card-main-content" style={{ textAlign: 'center', padding: '4rem 1.5rem', maxWidth: '560px', margin: '0 auto' }}>
          <h1 className="page-title" style={{ marginBottom: '0.75rem' }}>Card not found</h1>
          <p className="page-subtitle" style={{ marginBottom: '2rem' }}>
            Sorry, the digital business card at this link is unavailable or no longer active.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {location.state?.from ? (
              <button
                type="button"
                className="btn-primary-action"
                onClick={() => navigate(location.state.from)}
              >
                ← Back to Cards Monitoring
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-primary-action"
                  onClick={() => navigate('/cari')}
                >
                  Find Staff / Faculty
                </button>
                <button
                  type="button"
                  className="btn-outline-action"
                  onClick={() => navigate('/')}
                >
                  Back to Home
                </button>
              </>
            )}
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const handleDownloadImage = async () => {
    setIsExporting(true);
    try {
      await exportCardToImage('public-card-badge-target', card, 'png');
    } catch (e) {
      console.error(e);
    } finally {
      setIsExporting(false);
    }
  };

  const currentUrl = window.location.href;

  return (
    <div className="public-card-page">
      {/* Selalu gunakan layout publik pada halaman kartu publik */}
      {isFromAdmin ? <AdminNavbar active="aktivitas" /> : <PublicNavbar active="card" hideScanAction={true} />}

      {/* Main Content */}
      <div className="card-main-content">
        <div style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            className="btn-back-bubble"
            onClick={() => navigate(location.state?.from || '/cari')}
          >
            {location.state?.from?.includes('tab=cards') ? '← Back to Cards Monitoring' : '← Back to Find Staff'}
          </button>
        </div>
        <div className="page-header-container">
          <span className="verification-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <VerifiedIcon sx={{ fontSize: 16 }} />
            <span>Verified Digital Smart Card</span>
          </span>
          <h1 className="page-title">Digital Business Card</h1>
          <p className="page-subtitle">
            Official business profile of <strong>{card.namaLengkap}</strong> from {card.instansi}.
          </p>
        </div>

        {/* Realistic Business Card Showcase */}
        <div className="preview-showcase-wrapper">
          <DigitalCardBadge card={card} qrUrl={currentUrl} elementId="public-card-badge-target" />
        </div>

        {/* Action Panel */}
        <div className="card-details-panel">
          <div className="panel-grid">
            {/* Left Column: Bio & Organization */}
            <div className="panel-bio-box">
              <h3 className="panel-subheading">About & Bio</h3>
              <p className="bio-description">
                {card.bio || `${card.namaLengkap} is currently at ${card.instansi} as ${card.jabatan}. Open for networking, collaborations, and discussions.`}
              </p>

              <div className="company-badge-box">
                <div className="company-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BusinessIcon sx={{ fontSize: 24 }} />
                </div>
                <div>
                  <h4 className="company-name">{card.instansi || 'Independent'}</h4>
                  <p className="company-role">{card.jabatan || 'Member'}</p>
                </div>
              </div>
            </div>

            {/* Right Column: Direct Connect & Action Buttons */}
            <div className="panel-contacts-box">
              <h3 className="panel-subheading">Connect Directly</h3>

              <div className="contact-actions-list">
                {card.telepon && (
                  <a href={`tel:${card.telepon}`} className="action-contact-card">
                    <span className="contact-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <PhoneIcon sx={{ fontSize: 20 }} />
                    </span>
                    <div className="contact-info-col">
                      <span className="contact-type">Phone / WhatsApp</span>
                      <span className="contact-val">{card.telepon}</span>
                    </div>
                    <span className="contact-arrow">Call</span>
                  </a>
                )}

                {card.email && (
                  <a href={`mailto:${card.email}`} className="action-contact-card">
                    <span className="contact-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <EmailIcon sx={{ fontSize: 20 }} />
                    </span>
                    <div className="contact-info-col">
                      <span className="contact-type">Email Address</span>
                      <span className="contact-val">{card.email}</span>
                    </div>
                    <span className="contact-arrow">Email</span>
                  </a>
                )}

                {card.instagram && (
                  <div className="action-contact-card">
                    <span className="contact-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <InstagramIcon sx={{ fontSize: 20 }} />
                    </span>
                    <div className="contact-info-col">
                      <span className="contact-type">Instagram</span>
                      <span className="contact-val">
                        {card.instagram.startsWith('@')
                          ? card.instagram
                          : `@${card.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/+$/, '')}`}
                      </span>
                    </div>
                  </div>
                )}

                {card.twitterX && (
                  <div className="action-contact-card">
                    <span className="contact-icon" style={{ display: 'inline-flex', alignItems: 'center', fontWeight: 800 }}>
                      𝕏
                    </span>
                    <div className="contact-info-col">
                      <span className="contact-type">X / Twitter</span>
                      <span className="contact-val">{card.twitterX.startsWith('@') ? card.twitterX : `@${card.twitterX}`}</span>
                    </div>
                  </div>
                )}

                {card.facebook && (
                  <div className="action-contact-card">
                    <span className="contact-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <LanguageIcon sx={{ fontSize: 20 }} />
                    </span>
                    <div className="contact-info-col">
                      <span className="contact-type">Facebook</span>
                      <span className="contact-val">{card.facebook.replace(/^https?:\/\/(www\.)?facebook\.com\//, '')}</span>
                    </div>
                  </div>
                )}

                {card.linkedin && (
                  <div className="action-contact-card">
                    <span className="contact-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <WorkIcon sx={{ fontSize: 20 }} />
                    </span>
                    <div className="contact-info-col">
                      <span className="contact-type">LinkedIn Profile</span>
                      <span className="contact-val">{card.linkedin}</span>
                    </div>
                  </div>
                )}

                {card.portofolio && (
                  <a
                    href={card.portofolio.startsWith('http') ? card.portofolio : `https://${card.portofolio}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-contact-card"
                  >
                    <span className="contact-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                      <LanguageIcon sx={{ fontSize: 20 }} />
                    </span>
                    <div className="contact-info-col">
                      <span className="contact-type">Portfolio / Website</span>
                      <span className="contact-val">{card.portofolio.replace(/^https?:\/\//, '')}</span>
                    </div>
                    <span className="contact-arrow">Explore</span>
                  </a>
                )}
              </div>

              {/* Action Buttons */}
              <div className="bottom-action-buttons">
                {/* Download Card as Image (PNG HD) */}
                <button
                  className="btn-download-card-action"
                  onClick={handleDownloadImage}
                  disabled={isExporting}
                  title="Download digital business card as HD PNG image"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}
                >
                  {isExporting ? (
                    <>
                      <HourglassEmptyIcon sx={{ fontSize: 18 }} />
                      <span>Exporting Image...</span>
                    </>
                  ) : (
                    <>
                      <ImageOutlinedIcon sx={{ fontSize: 18 }} />
                      <span>Download Card Image</span>
                    </>
                  )}
                </button>
                {/* Tombol Ajukan Janji Temu untuk pengunjung */}
                <button
                  className="btn-accent-appointment"
                  onClick={() => navigate(`/janji-temu/${card.slug || card.id || targetSlugOrId}?sumber=${slug ? 'link' : 'qr'}`)}
                >
                  📅 Schedule Appointment (PRM)
                </button>
              </div>

              {savedSuccess && (
                <div className="success-toast" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircleOutlineIcon sx={{ fontSize: 18 }} />
                  <span>Contact file ({card.namaLengkap}.vcf) downloaded successfully!</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Global Campus Footer */}
      <Footer />
    </div>
  );
};

export default PublicCard;