import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PublicNavbar from '../Navbar/PublicNavbar';
import Footer from '../Footer/Footer';
import { cariKartu } from '../../services/kartuService';
import SearchIcon from '@mui/icons-material/Search';
import PersonIcon from '@mui/icons-material/Person';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import './CariPegawai.css';

const CariPegawai = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('cari') || '';
  const [kataKunci, setKataKunci] = useState(initialQuery);
  const [debouncedKata, setDebouncedKata] = useState(initialQuery);
  const [hasil, setHasil] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Debounce input pencarian (300ms) dan sinkronkan ke query string ?cari=...
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKata(kataKunci);
      if (kataKunci.trim()) {
        setSearchParams({ cari: kataKunci }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [kataKunci, setSearchParams]);

  // Ambil data dari kartuService saat debouncedKata berubah
  useEffect(() => {
    let isMounted = true;
    const fetchKartu = async () => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const data = await cariKartu(debouncedKata);
        if (isMounted) {
          setHasil(data);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg('Terjadi kesalahan saat memuat daftar pegawai/dosen. Silakan coba lagi.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchKartu();
    return () => {
      isMounted = false;
    };
  }, [debouncedKata]);

  const getInitials = (nama) => {
    if (!nama) return 'PB';
    return nama
      .split(' ')
      .filter((part) => part.length > 0 && !part.endsWith('.'))
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'PB';
  };

  return (
    <div className="cari-page-container">
      <PublicNavbar active="cari" />

      <main className="cari-main-content">
        <div className="cari-header-box">
          <span className="cari-badge">Direktori Publik Polibatam</span>
          <h1 className="cari-title">Cari Pegawai / Dosen</h1>
          <p className="cari-subtitle">
            Temukan pegawai atau dosen Politeknik Negeri Batam untuk melihat profil kartu nama digital dan mengajukan janji temu tanpa perlu login.
          </p>

          <div className="cari-search-wrapper">
            <label htmlFor="cari-pegawai-input" className="cari-label">
              Cari berdasarkan nama atau unit kerja
            </label>
            <div className="cari-input-group">
              <SearchIcon className="cari-search-icon" sx={{ fontSize: 22 }} aria-hidden="true" />
              <input
                id="cari-pegawai-input"
                type="text"
                className="cari-input"
                placeholder="Ketik nama atau unit (misal: Informatika, Nadia)..."
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                autoComplete="off"
              />
              {kataKunci && (
                <button
                  type="button"
                  className="cari-clear-btn"
                  onClick={() => setKataKunci('')}
                  aria-label="Hapus kata kunci pencarian"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </div>

        {/* State: Memuat */}
        {isLoading && (
          <div className="cari-state-box" role="status" aria-live="polite">
            <div className="cari-spinner" aria-hidden="true"></div>
            <p className="cari-state-text">Memuat daftar pegawai/dosen...</p>
          </div>
        )}

        {/* State: Error */}
        {!isLoading && errorMsg && (
          <div className="cari-state-box cari-state-error" role="alert">
            <WarningAmberIcon sx={{ fontSize: 40, color: '#dc2626' }} />
            <p className="cari-state-text">{errorMsg}</p>
            <button
              type="button"
              className="cari-retry-btn"
              onClick={() => setDebouncedKata((prev) => prev + '')}
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* State: Tidak ditemukan */}
        {!isLoading && !errorMsg && hasil.length === 0 && (
          <div className="cari-state-box" role="status">
            <SearchOffIcon sx={{ fontSize: 44, color: '#64748b' }} />
            <h2 className="cari-empty-title">Tidak ditemukan</h2>
            <p className="cari-state-text">
              Tidak ada pegawai atau dosen yang cocok dengan kata kunci "{debouncedKata}".
            </p>
          </div>
        )}

        {/* Daftar Hasil Pencarian (Hanya foto/inisial, nama, jabatan, unit) */}
        {!isLoading && !errorMsg && hasil.length > 0 && (
          <div className="cari-results-grid" aria-label="Hasil pencarian pegawai dan dosen">
            {hasil.map((item) => (
              <article key={item.id} className="cari-card">
                <div className="cari-card-top">
                  <div className="cari-avatar">
                    {item.foto ? (
                      <img src={item.foto} alt={item.nama} className="cari-avatar-img" />
                    ) : (
                      <span className="cari-avatar-initials">{getInitials(item.nama)}</span>
                    )}
                  </div>
                  <div className="cari-card-info">
                    <h2 className="cari-card-name">{item.nama}</h2>
                    <p className="cari-card-role">{item.jabatan}</p>
                    <p className="cari-card-unit">{item.unit}</p>
                  </div>
                </div>

                <div className="cari-card-actions">
                  <button
                    type="button"
                    className="cari-btn-profil"
                    onClick={() => navigate(`/kartu/${item.slug}`)}
                  >
                    <PersonIcon sx={{ fontSize: 18 }} />
                    <span>Lihat Profil</span>
                  </button>
                  <button
                    type="button"
                    className="cari-btn-janji"
                    onClick={() => navigate(`/janji-temu/${item.slug}?sumber=pencarian`)}
                  >
                    <CalendarMonthIcon sx={{ fontSize: 18 }} />
                    <span>Ajukan Janji Temu</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default CariPegawai;
