import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PublicNavbar from '../Navbar/PublicNavbar';
import Footer from '../Footer/Footer';
import DigitalCardBadge from '../KartuNama/DigitalCardBadge';
import { getCardById, exportCardToPDF } from '../../utils/cardStorage';
import { ambilKartuBySlug } from '../../services/kartuService';
import './PublicCard.css';

const PublicCard = () => {
  const navigate = useNavigate();
  const { id, slug } = useParams();
  const targetSlugOrId = slug || id;
  const [card, setCard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadCard = async () => {
      setIsLoading(true);
      setNotFound(false);
      if (slug) {
        const serviceCard = await ambilKartuBySlug(slug);
        if (!isMounted) return;
        if (serviceCard) {
          setCard(serviceCard);
        } else {
          // Cek apakah slug cocok dengan kartu pengguna internal yang sedang login / tersimpan
          const userCard = getUserCard();
          if (userCard && userCard.id === slug) {
            setCard(userCard);
          } else {
            setNotFound(true);
          }
        }
      } else {
        const cardData = getCardById(id);
        if (isMounted) setCard(cardData);
      }
      if (isMounted) setIsLoading(false);
    };
    loadCard();
    return () => { isMounted = false; };
  }, [id, slug]);

  if (isLoading) {
    return (
      <div className="public-card-page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <p>Memuat kartu nama digital...</p>
      </div>
    );
  }

  if (notFound || !card) {
    return (
      <div className="public-card-page">
        <PublicNavbar active="cari" hideScanAction={true} />
        <div className="card-main-content" style={{ textAlign: 'center', padding: '4rem 1.5rem', maxWidth: '560px', margin: '0 auto' }}>
          <h1 className="page-title" style={{ marginBottom: '0.75rem' }}>Kartu tidak ditemukan</h1>
          <p className="page-subtitle" style={{ marginBottom: '2rem' }}>
            Maaf, kartu nama digital dengan tautan tersebut tidak tersedia atau sudah tidak aktif.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-primary-action"
              onClick={() => navigate('/cari')}
            >
              Cari Pegawai / Dosen
            </button>
            <button
              type="button"
              className="btn-outline-action"
              onClick={() => navigate('/')}
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const handleDownloadPDF = async () => {
    setIsExporting(true);
    try {
      await exportCardToPDF('public-card-badge-target', card);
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
      <PublicNavbar active="card" hideScanAction={true} />

      {/* Main Content */}
      <div className="card-main-content">
        <div className="page-header-container">
          <span className="verification-badge">
            ✓ Verified Digital Smart Card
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
                <div className="company-icon">🏢</div>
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
                    <span className="contact-icon">📞</span>
                    <div className="contact-info-col">
                      <span className="contact-type">Phone / WhatsApp</span>
                      <span className="contact-val">{card.telepon}</span>
                    </div>
                    <span className="contact-arrow">Call ↗</span>
                  </a>
                )}

                {card.email && (
                  <a href={`mailto:${card.email}`} className="action-contact-card">
                    <span className="contact-icon">✉️</span>
                    <div className="contact-info-col">
                      <span className="contact-type">Email Address</span>
                      <span className="contact-val">{card.email}</span>
                    </div>
                    <span className="contact-arrow">Email ↗</span>
                  </a>
                )}

                {card.twitterX && (
                  <a
                    href={card.twitterX.startsWith('http') ? card.twitterX : `https://x.com/${card.twitterX.replace(/^@/, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-contact-card"
                  >
                    <span className="contact-icon">𝕏</span>
                    <div className="contact-info-col">
                      <span className="contact-type">X / Twitter</span>
                      <span className="contact-val">{card.twitterX.startsWith('@') ? card.twitterX : `@${card.twitterX}`}</span>
                    </div>
                    <span className="contact-arrow">Follow ↗</span>
                  </a>
                )}

                {card.facebook && (
                  <a
                    href={card.facebook.startsWith('http') ? card.facebook : `https://facebook.com/${card.facebook}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-contact-card"
                  >
                    <span className="contact-icon">🌐</span>
                    <div className="contact-info-col">
                      <span className="contact-type">Facebook</span>
                      <span className="contact-val">{card.facebook.replace(/^https?:\/\/(www\.)?facebook\.com\//, '')}</span>
                    </div>
                    <span className="contact-arrow">View ↗</span>
                  </a>
                )}

                {card.linkedin && (
                  <a
                    href={card.linkedin.startsWith('http') ? card.linkedin : `https://linkedin.com/in/${card.linkedin}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-contact-card"
                  >
                    <span className="contact-icon">💼</span>
                    <div className="contact-info-col">
                      <span className="contact-type">LinkedIn Profile</span>
                      <span className="contact-val">{card.linkedin}</span>
                    </div>
                    <span className="contact-arrow">Visit ↗</span>
                  </a>
                )}

                {card.portofolio && (
                  <a
                    href={card.portofolio.startsWith('http') ? card.portofolio : `https://${card.portofolio}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-contact-card"
                  >
                    <span className="contact-icon">🌐</span>
                    <div className="contact-info-col">
                      <span className="contact-type">Portfolio / Website</span>
                      <span className="contact-val">{card.portofolio.replace(/^https?:\/\//, '')}</span>
                    </div>
                    <span className="contact-arrow">Explore ↗</span>
                  </a>
                )}
              </div>

              {/* Action Buttons */}
              <div className="bottom-action-buttons">
                {/* Always provide PDF Download format for digital card profile */}
                <button
                  className="btn-primary-action"
                  onClick={handleDownloadPDF}
                  disabled={isExporting}
                  title="Unduh kartu nama digital dalam format dokumen PDF"
                >
                  {isExporting ? '⏳ Exporting PDF...' : '📄 Download PDF Card'}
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
                <div className="success-toast">
                  ✓ Contact file ({card.namaLengkap}.vcf) downloaded successfully!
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