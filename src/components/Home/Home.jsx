import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import Footer from '../Footer/Footer';
import DigitalCardBadge from '../KartuNama/DigitalCardBadge';
import { exportCardToImage } from '../../utils/cardStorage';
import { ambilKartuSayaApi } from '../../services/kartuService';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import LaunchIcon from '@mui/icons-material/Launch';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import './Home.css';

const Home = () => {
  const [card, setCard] = useState({});
  const [isExporting, setIsExporting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    ambilKartuSayaApi()
      .then((data) => {
        if (isMounted && data) {
          setCard(data);
        }
      })
      .catch((err) => {
        console.error('Gagal memuat kartu saya di Home:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const resolvedCardId = card.id || (card.namaLengkap ? card.namaLengkap.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') : 'aprillia-bunga');
  const cardUrl = `${window.location.origin}/card/${resolvedCardId}`;

  const handleDownloadImage = async () => {
    setIsExporting(true);
    try {
      await exportCardToImage('home-business-card', card, 'png');
    } catch (e) {
      console.error(e);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="home-container">
      {/* Navbar sesuai Beranda asli */}
      <Navbar active="home" />

      <main className="main-content">
        <div className="dashboard-grid">
          {/* Sisi Kiri: Kartu Nama Digital Standar Profesional */}
          <div className="solid-card business-card-display">
            <div className="bc-header-row">
              <div>
                <h2 className="bc-title">My Digital Card</h2>
                <p className="bc-subtitle">Registered user profile & business badge</p>
              </div>
              <button
                className="btn-edit-card-link"
                onClick={() => navigate('/kartu-nama')}
              >
                Edit Card
              </button>
            </div>

            {/* Kartu Nama Digital Visual Standar */}
            <div className="digital-card-showcase-box">
              <DigitalCardBadge
                card={card}
                qrUrl={cardUrl}
                elementId="home-business-card"
              />
            </div>

            {/* Tombol Aksi Kartu */}
            <div className="card-quick-actions">
              <button
                className="btn-pdf-download"
                onClick={handleDownloadImage}
                disabled={isExporting}
                title="Download digital business card as high resolution PNG image"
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

              <button
                className="btn-preview-link"
                onClick={() => navigate(`/card/${card.id}`)}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
              >
                <span>Preview Digital Card</span>
                <LaunchIcon sx={{ fontSize: 16 }} />
              </button>
            </div>
          </div>

          {/* Sisi Kanan: Detail Informasi Profil */}
          <div className="solid-card profile-info-card">
            <h3 className="pi-title">Profile Overview</h3>
            <p className="pi-subtitle">Account information displayed on your smart card</p>

            <div className="pi-fields">
              <div className="pi-field">
                <label className="pi-label">Full Name</label>
                <div className="pi-value">{card.namaLengkap || 'Aprillia Bunga Lestari'}</div>
              </div>

              <div className="pi-field">
                <label className="pi-label">Department & Campus</label>
                <div className="pi-value">{card.jabatan || 'Student'} - {card.instansi || 'Politeknik Negeri Batam'}</div>
              </div>

              <div className="pi-field">
                <label className="pi-label">Phone Number</label>
                <div className="pi-value">{card.telepon || '08123478010'}</div>
              </div>

              <div className="pi-field">
                <label className="pi-label">Email Address</label>
                <div className="pi-value">{card.email || 'smart.card@gmail.com'}</div>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => navigate('/jadwal-prm')}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--primary, #12417D)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                <CalendarMonthIcon sx={{ fontSize: 18 }} />
                <span>View PRM Schedule Calendar →</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '10px',
                  border: '1.5px solid var(--primary, #12417D)',
                  background: 'transparent',
                  color: 'var(--primary, #12417D)',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
              >
                Manage Full Profile Account →
              </button>
            </div>
          </div>
        </div>

      </main>

      {/* Global Campus Footer */}
      <Footer />
    </div>
  );
};

export default Home;