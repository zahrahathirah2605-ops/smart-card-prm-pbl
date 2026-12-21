import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import Footer from '../Footer/Footer';
import DigitalCardBadge from './DigitalCardBadge';
import { ambilKartuSayaApi } from '../../services/kartuService';
import { exportCardToImage } from '../../utils/cardStorage';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EditIcon from '@mui/icons-material/Edit';
import '../PublicCard/PublicCard.css';

const PreviewKartu = () => {
  const navigate = useNavigate();
  const [card, setCard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const loadMyCard = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await ambilKartuSayaApi();
      setCard(data);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat pratinjau kartu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMyCard();
  }, []);

  const handleCopyLink = () => {
    if (!card) return;
    const shareUrl = `${window.location.origin}/kartu/${card.slug || card.id}`;
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    });
  };

  const handleDownloadImage = async () => {
    if (!card) return;
    setIsExporting(true);
    try {
      await exportCardToImage('internal-preview-card', card, 'png');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="public-card-page">
      <Navbar active="card" />

      <div className="card-main-content">
        <div style={{ marginBottom: '1rem' }}>
          <button type="button" className="btn-back-bubble" onClick={() => navigate('/home')}>
            ← Back to Home
          </button>
        </div>

        <div className="page-header-container">
          <span className="verification-badge">Internal Card Preview</span>
          <h1 className="page-title">My Digital Business Card</h1>
          <p className="page-subtitle">
            This is how your official business card appears to partners and visitors.
          </p>
        </div>

        {isLoading && (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p>Loading your digital business card...</p>
          </div>
        )}

        {!isLoading && errorMsg && (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#dc2626' }}>
            <p>{errorMsg}</p>
            <button type="button" className="btn-primary-action" onClick={loadMyCard}>
              Try Again
            </button>
          </div>
        )}

        {!isLoading && !errorMsg && card && (
          <>
            <div className="preview-showcase-wrapper">
              <DigitalCardBadge
                card={card}
                qrUrl={`${window.location.origin}/kartu/${card.slug || card.id}`}
                elementId="internal-preview-card"
              />
            </div>

            <div className="card-details-panel">
              <div className="bottom-action-buttons" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn-download-card-action"
                  onClick={handleDownloadImage}
                  disabled={isExporting}
                >
                  <ImageOutlinedIcon sx={{ fontSize: 18 }} />
                  <span>{isExporting ? 'Exporting...' : 'Download Card Image'}</span>
                </button>

                <button
                  type="button"
                  className="btn-outline-action"
                  onClick={handleCopyLink}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <ContentCopyIcon sx={{ fontSize: 18 }} />
                  <span>{linkCopied ? 'Link Copied' : 'Copy Card Link'}</span>
                </button>

                <button
                  type="button"
                  className="btn-outline-action"
                  onClick={() => navigate('/kartu-nama')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  <EditIcon sx={{ fontSize: 18 }} />
                  <span>Edit My Card Details</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default PreviewKartu;
