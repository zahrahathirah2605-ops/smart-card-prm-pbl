import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PublicNavbar from '../Navbar/PublicNavbar';
import Footer from '../Footer/Footer';
import Pagination from '../Common/Pagination';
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
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 9;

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
    setCurrentPage(1);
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
          setErrorMsg('Failed to load faculty & staff directory. Please try again.');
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
        <div style={{ marginBottom: '1.25rem' }}>
          <button
            type="button"
            className="btn-back-bubble"
            onClick={() => navigate('/')}
          >
            ← Back to Home
          </button>
        </div>

        <div className="cari-header-box">
          <span className="cari-badge">Polibatam Public Directory</span>
          <h1 className="cari-title">Find Faculty &amp; Staff</h1>
          <p className="cari-subtitle">
            Search Politeknik Negeri Batam faculty or staff to view their digital business card profile and request an appointment without logging in.
          </p>

          <div className="cari-search-wrapper">
            <label htmlFor="cari-pegawai-input" className="cari-label">
              Search by name or unit
            </label>
            <div className="cari-input-group">
              <SearchIcon className="cari-search-icon" sx={{ fontSize: 22 }} aria-hidden="true" />
              <input
                id="cari-pegawai-input"
                type="text"
                className="cari-input"
                placeholder="Type a name or unit (e.g. Informatics, Nadia)..."
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                autoComplete="off"
              />
              {kataKunci && (
                <button
                  type="button"
                  className="cari-clear-btn"
                  onClick={() => setKataKunci('')}
                  aria-label="Clear search keyword"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </div>

        {/* State: Loading */}
        {isLoading && (
          <div className="cari-state-box" role="status" aria-live="polite">
            <div className="cari-spinner" aria-hidden="true"></div>
            <p className="cari-state-text">Loading faculty &amp; staff directory...</p>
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
              Try Again
            </button>
          </div>
        )}

        {/* State: Empty */}
        {!isLoading && !errorMsg && hasil.length === 0 && (
          <div className="cari-state-box" role="status">
            <SearchOffIcon sx={{ fontSize: 44, color: '#64748b' }} />
            <h2 className="cari-empty-title">No results found</h2>
            <p className="cari-state-text">
              No faculty or staff matched &ldquo;{debouncedKata}&rdquo;.
            </p>
          </div>
        )}

        {/* Search Results (Only photo/initials, name, title, unit) */}
        {!isLoading && !errorMsg && hasil.length > 0 && (
          <>
          <div className="cari-results-grid" aria-label="Faculty and staff search results">
            {hasil
              .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
              .map((item) => (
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
                    <span>View Profile</span>
                  </button>
                  <button
                    type="button"
                    className="cari-btn-janji"
                    onClick={() => navigate(`/janji-temu/${item.slug}?sumber=pencarian`)}
                  >
                    <CalendarMonthIcon sx={{ fontSize: 18 }} />
                    <span>Request Appointment</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
          {hasil.length > ITEMS_PER_PAGE && (
            <Pagination
              currentPage={currentPage}
              totalItems={hasil.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={(page) => {
                setCurrentPage(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default CariPegawai;
