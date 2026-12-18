import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scanner } from '@yudiel/react-qr-scanner';
import Navbar from '../Navbar/Navbar';
import PublicNavbar from '../Navbar/PublicNavbar';
import Footer from '../Footer/Footer';
import { getUserCard } from '../../utils/cardStorage';
import './ScanQR.css';

const ScanQR = () => {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraActive, setCameraActive] = useState(true);

  const processScannedValue = (rawValue) => {
    if (!rawValue) return;
    setIsProcessing(true);
    setError(null);

    try {
      const trimmed = rawValue.trim();

      // Full URL handling
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        const parsedUrl = new URL(trimmed);

        if (parsedUrl.pathname.startsWith('/card/')) {
          navigate(parsedUrl.pathname + parsedUrl.search);
          return;
        }

        if (parsedUrl.origin === window.location.origin) {
          navigate(parsedUrl.pathname + parsedUrl.search);
          return;
        }

        window.location.href = trimmed;
      }
      // Internal card path
      else if (trimmed.startsWith('/card/')) {
        navigate(trimmed);
      }
      // Raw card identifier
      else {
        const cleanId = encodeURIComponent(trimmed);
        navigate(`/card/${cleanId}`);
      }
    } catch (err) {
      console.error('QR Parsing Error:', err);
      setError('Invalid QR Code data format.');
      setIsProcessing(false);
    }
  };

  const handleScan = (result) => {
    if (!result || result.length === 0 || isProcessing) return;
    const rawValue = result[0]?.rawValue;
    if (rawValue) {
      processScannedValue(rawValue);
    }
  };

  const handleError = (err) => {
    console.warn('Camera scan notice:', err);
    setError('Camera permission is unavailable or blocked. Please grant camera access, or use the Quick Test simulation below.');
  };

  const handleTestScan = (cardId) => {
    setIsProcessing(true);
    setTimeout(() => {
      navigate(`/card/${cardId}`);
    }, 400);
  };

  const currentCard = getUserCard();
  const loggedRole = localStorage.getItem('smart_card_logged_role');

  return (
    <div className="scan-qr-container">
      {/* If logged in, show User Navbar. Otherwise, show PublicNavbar */}
      {loggedRole ? <Navbar active="home" /> : <PublicNavbar hideScanAction={true} />}

      {/* Main Content */}
      <div className="scan-main-content">
        <div style={{ width: '100%', maxWidth: '580px', marginBottom: '1rem', textAlign: 'left' }}>
          <button
            type="button"
            className="btn-back-bubble"
            onClick={() => navigate('/')}
          >
            ← Back to Home
          </button>
        </div>
        <h1 className="scan-title">Scan Digital Business Card</h1>
        <p className="scan-subtitle">
          Point your device camera at a partner's Smart Card QR code to view their digital credentials and schedule an appointment.
        </p>

        <div className="scan-card">
          <div className="scanner-wrapper">
            {cameraActive && (
              <Scanner
                onScan={handleScan}
                onError={handleError}
                paused={isProcessing}
                components={{
                  audio: false,
                  finder: true,
                }}
              />
            )}
            {isProcessing && (
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(18, 65, 125, 0.9)',
                color: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: '8px',
                zIndex: 10
              }}>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                  QR Code Detected Successfully!
                </div>
                <div style={{ fontSize: '0.85rem' }}>Opening digital business card...</div>
              </div>
            )}
          </div>

          {error && (
            <div style={{
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              marginBottom: '1rem',
              width: '100%'
            }}>
              <p className="scan-error" style={{ margin: 0, color: '#e11d48', fontSize: '0.85rem' }}>
                {error}
              </p>
            </div>
          )}

          <p className="scan-instruction">
            Align the QR code within the target frame to scan
          </p>
        </div>
      </div>

      {/* Global Campus Footer */}
      <Footer />
    </div>
  );
};

export default ScanQR;