import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AdminNavbar from './AdminNavbar';
import Footer from '../Footer/Footer';
import Pagination from '../Common/Pagination';
import { getAdminActivitiesApi, getAdminCardsApi, getAdminStatisticsApi } from '../../services/adminService';
import { jsPDF } from 'jspdf';
import { QRCodeSVG } from 'qrcode.react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import CloseIcon from '@mui/icons-material/Close';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import './AdminAktivitas.css';

const AdminAktivitas = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') === 'cards' ? 'cards' : 'logs';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [cardsPage, setCardsPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  const CARDS_PER_PAGE = 6;
  const [stats, setStats] = useState({ totalUsers: 0, activeUsers: 0, totalCards: 0 });

  const [searchLog, setSearchLog] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState('');

  const loadAllData = async () => {
    const [logsRes, cardsRes, statsRes] = await Promise.allSettled([
      getAdminActivitiesApi(),
      getAdminCardsApi(),
      getAdminStatisticsApi(),
    ]);

    if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value)) {
      const mapKategori = (akt = '') => {
        const a = String(akt).toLowerCase();
        if (a.includes('login') || a.includes('auth')) return 'Authentication';
        if (a.includes('kartu') || a.includes('card')) return 'Business Card';
        if (a.includes('janji') || a.includes('kontak') || a.includes('prm')) return 'PRM Interaction';
        if (a.includes('akun') || a.includes('user') || a.includes('password')) return 'Account Access';
        return 'System';
      };
      const normalized = logsRes.value.map((row) => {
        const dt = row.waktu ? new Date(row.waktu) : null;
        const formattedTime = dt && !Number.isNaN(dt.getTime())
          ? dt.toLocaleString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '-';
        return {
          id: `LOG-${String(row.id ?? '').padStart(3, '0')}`,
          aktor: row.aktor || 'System / Visitor',
          email: row.email || '-',
          kategori: mapKategori(row.aktivitas),
          aksi: row.keterangan || row.aktivitas || '-',
          status: 'Sukses',
          statusClass: 'log-success',
          timestamp: formattedTime,
          waktu: formattedTime,
        };
      });
      setLogs(normalized);
    } else {
      setLogs([]);
    }

    let nextCardsLength = 0;
    if (cardsRes.status === 'fulfilled' && Array.isArray(cardsRes.value)) {
      const apiCards = cardsRes.value.map((c) => ({
        ...c,
        status: c.statusAkun || (c.tampilPublik ? 'Aktif' : 'Nonaktif'),
      }));
      nextCardsLength = apiCards.length;
      setUsers(apiCards);
    } else {
      setUsers([]);
    }

    const nextLogsLength = logsRes.status === 'fulfilled' && Array.isArray(logsRes.value)
      ? logsRes.value.length
      : 0;
    const apiStats = statsRes.status === 'fulfilled' && statsRes.value ? statsRes.value : {};
    setStats({
      totalAktivitas: nextLogsLength,
      penggunaAktif: apiStats.penggunaAktif ?? 0,
      totalPengguna: apiStats.totalPengguna ?? 0,
      penggunaNonaktif: apiStats.penggunaNonaktif ?? 0,
      totalCards: nextCardsLength,
      totalInteraksiPRM: logsRes.status === 'fulfilled' && Array.isArray(logsRes.value)
        ? logsRes.value.filter((r) => {
            const a = String(r.aktivitas || '').toLowerCase();
            return a.includes('janji') || a.includes('kontak') || a.includes('prm');
          }).length
        : 0,
    });
  };

  useEffect(() => {
    loadAllData();
    const handleStorageChange = () => loadAllData();
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const showNotification = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Simulate new user activity event
  const handleSimulateActivity = () => {
    const sampleEvents = [
      {
        aktor: 'Aprillia Bunga Lestari',
        email: 'smart.card@gmail.com',
        kategori: 'Business Card',
        aksi: 'Shared digital business card via QR Code to a new partner',
        status: 'Sukses',
        statusClass: 'log-success'
      },
      {
        aktor: 'Budi Santoso, M.Kom',
        email: 'budi.santoso@inovasidigital.id',
        kategori: 'Authentication',
        aksi: 'Logged in to registered user dashboard profile',
        status: 'Sukses',
        statusClass: 'log-success'
      },
      {
        aktor: 'Siti Rahma, S.T., M.Sc',
        email: 'siti.rahma@polibatam.ac.id',
        kategori: 'PRM Interaction',
        aksi: 'Accepted PBL research meeting appointment request',
        status: 'Sukses',
        statusClass: 'log-success'
      }
    ];

    const randomEvent = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
    addActivityLog(randomEvent);
    loadAllData();
    showNotification(`New activity from ${randomEvent.aktor} logged to the system!`);
  };

  // Export logs to PDF
  const handleExportCSV = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    doc.setFontSize(14);
    doc.text('Smart Business Card & PRM - Activity Audit Logs', 40, 40);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString('en-GB')}  |  Total: ${logs.length} logs`, 40, 56);

    let y = 80;
    doc.setFontSize(8);
    doc.setFont(undefined, 'bold');
    doc.text('ID', 40, y);
    doc.text('Time', 95, y);
    doc.text('Actor', 195, y);
    doc.text('Email', 300, y);
    doc.text('Category', 450, y);
    doc.text('Activity', 540, y);
    doc.setFont(undefined, 'normal');
    y += 14;

    logs.forEach((l) => {
      if (y > 540) {
        doc.addPage();
        y = 40;
      }
      doc.text(String(l.id || '-'), 40, y);
      doc.text(String(l.timestamp || '-').slice(0, 22), 95, y);
      doc.text(String(l.aktor || '-').slice(0, 22), 195, y);
      doc.text(String(l.email || '-').slice(0, 30), 300, y);
      doc.text(String(l.kategori || '-').slice(0, 18), 450, y);
      doc.text(String(l.aksi || '-').slice(0, 55), 540, y);
      y += 16;
    });

    doc.save(`Activity_Logs_SmartCard_${new Date().toISOString().slice(0, 10)}.pdf`);
    showNotification('Activity logs PDF file downloaded successfully!');
  };

  const translateLogAction = (text = '') => {
    const raw = String(text || '');
    return raw
      .replace(/^Login berhasil ke platform SmartCard PRM$/i, 'Successfully logged in to SmartCard PRM platform')
      .replace(/^Login berhasil/i, 'Successful login')
      .replace(/^Menyimpan kontak relasi/i, 'Saved relationship contact')
      .replace(/^Menghapus kontak relasi/i, 'Deleted relationship contact')
      .replace(/^Memperbarui data kartu nama digital & bio profil$/i, 'Updated digital business card data and bio profile')
      .replace(/^Memperbarui kartu nama digital/i, 'Updated digital business card')
      .replace(/^Mengonfirmasi janji temu PRM dengan mitra industri$/i, 'Confirmed PRM appointment with industry partner')
      .replace(/^Mengunduh format PDF kartu nama digital untuk cetak$/i, 'Downloaded digital business card PDF format for printing')
      .replace(/^Menonaktifkan akses akun/i, 'Deactivated account access for')
      .replace(/^Menambahkan akun pengguna baru/i, 'Added new user account')
      .replace(/^Admin membuat akun baru/i, 'Admin created a new account')
      .replace(/^Admin memperbarui akun/i, 'Admin updated account')
      .replace(/^Admin menghapus akun pengguna/i, 'Admin deleted user account')
      .replace(/^Admin mengubah visibilitas kartu/i, 'Admin changed card visibility')
      .replace(/^Pengunjung\s+(.+?)\s+mengajukan janji temu kepada\s+(.+)$/i, 'Visitor $1 requested an appointment with $2')
      .replace(/^Memproses janji temu\s+(#\d+)\s+menjadi\s+Disetujui$/i, 'Processed appointment $1 as Accepted')
      .replace(/^Memproses janji temu\s+(#\d+)\s+menjadi\s+Ditolak$/i, 'Processed appointment $1 as Declined')
      .replace(/^Memproses janji temu/i, 'Processed appointment')
      .replace(/^Mengubah kata sandi akun$/i, 'Updated account password')
      .replace(/\s+menjadi\s+Visible/i, ' to Visible')
      .replace(/\s+menjadi\s+Hidden/i, ' to Hidden');
  };

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    const matchSearch =
      log.aktor.toLowerCase().includes(searchLog.toLowerCase()) ||
      log.email.toLowerCase().includes(searchLog.toLowerCase()) ||
      log.aksi.toLowerCase().includes(searchLog.toLowerCase()) ||
      log.id.toLowerCase().includes(searchLog.toLowerCase());

    const matchCategory =
      categoryFilter === 'ALL' ||
      (categoryFilter === 'Business Card' && (log.kategori === 'Kartu Nama' || log.kategori === 'Business Card')) ||
      (categoryFilter === 'Authentication' && (log.kategori === 'Autentikasi' || log.kategori === 'Authentication')) ||
      (categoryFilter === 'PRM Interaction' && (log.kategori === 'PRM Interaksi' || log.kategori === 'PRM Interaction')) ||
      (categoryFilter === 'Account Access' && (log.kategori === 'Akses Akun' || log.kategori === 'Account Access')) ||
      log.kategori === categoryFilter;

    return matchSearch && matchCategory;
  });

  return (
    <div className="admin-page-container">
      <AdminNavbar active="aktivitas" />

      <main className="admin-main-wrap">
        {/* Toast */}
        {toastMessage && (
          <div className="admin-toast-banner success">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}><CheckCircleOutlineIcon sx={{ fontSize: 16 }} /> {toastMessage}</span>
            <button onClick={() => setToastMessage('')} style={{ display: 'inline-flex', alignItems: 'center' }}><CloseIcon sx={{ fontSize: 14 }} /></button>
          </div>
        )}

        {/* Page Header */}
        <div className="admin-page-header">
          <div>
           
            <h1 className="admin-page-title">Centralized Monitoring & Statistics</h1>
            <p className="admin-page-desc">
              Monitor digital business cards, internal user activity logs, and centralized application usage statistics.
            </p>
          </div>

          <div className="header-action-group">
            <button className="btn-secondary-audit" onClick={handleSimulateActivity}>
              Simulate Activity
            </button>
            <button className="btn-primary-audit" onClick={handleExportCSV}>
              Export PDF Log
            </button>
          </div>
        </div>

        {/* FR-14: Centralized Statistics Overview */}
        <div className="kpi-stats-grid">
          <div
            className="kpi-card"
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            title="View all activity audit logs"
            onClick={() => {
              setActiveTab('logs');
              setCategoryFilter('ALL');
              setCurrentPage(1);
              navigate('/admin/aktivitas?tab=logs', { replace: true });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveTab('logs');
                setCategoryFilter('ALL');
                setCurrentPage(1);
                navigate('/admin/aktivitas?tab=logs', { replace: true });
              }
            }}
          >
            <div className="kpi-icon-wrap blue">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
              </svg>
            </div>
            <div className="kpi-content">
              <span className="kpi-title">Total Activity Logs</span>
              <div className="kpi-value">{stats.totalAktivitas ?? logs.length}</div>
              <span className="kpi-sub green">↑ Real-time tracking</span>
            </div>
          </div>

          <div
            className="kpi-card"
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            title="Go to Users management"
            onClick={() => navigate('/admin/pengguna')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('/admin/pengguna');
              }
            }}
          >
            <div className="kpi-icon-wrap orange">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
            <div className="kpi-content">
              <span className="kpi-title">Active Registered Users</span>
              <div className="kpi-value">{stats.penggunaAktif ?? 0} / {stats.totalPengguna ?? 0}</div>
              <span className="kpi-sub">{stats.penggunaNonaktif ?? 0} Deactivated</span>
            </div>
          </div>

          <div
            className="kpi-card"
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            title="View Digital Business Cards Monitoring"
            onClick={() => {
              setActiveTab('cards');
              setCardsPage(1);
              navigate('/admin/aktivitas?tab=cards', { replace: true });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveTab('cards');
                setCardsPage(1);
                navigate('/admin/aktivitas?tab=cards', { replace: true });
              }
            }}
          >
            <div className="kpi-icon-wrap green">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                <line x1="2" y1="10" x2="22" y2="10"></line>
              </svg>
            </div>
            <div className="kpi-content">
              <span className="kpi-title">Recorded Digital Cards</span>
              <div className="kpi-value">{users.length}</div>
              <span className="kpi-sub green">Cloud QR Synchronized</span>
            </div>
          </div>

          <div
            className="kpi-card"
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            title="Filter logs to PRM Interactions"
            onClick={() => {
              setActiveTab('logs');
              setCategoryFilter('PRM Interaction');
              setCurrentPage(1);
              navigate('/admin/aktivitas?tab=logs', { replace: true });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveTab('logs');
                setCategoryFilter('PRM Interaction');
                setCurrentPage(1);
                navigate('/admin/aktivitas?tab=logs', { replace: true });
              }
            }}
          >
            <div className="kpi-icon-wrap purple">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
              </svg>
            </div>
            <div className="kpi-content">
              <span className="kpi-title">PRM Appointments & Interactions</span>
              <div className="kpi-value">{stats.totalInteraksiPRM ?? 0}</div>
              <span className="kpi-sub">Partner relations meetings</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="admin-tab-nav">
          <button
            className={`admin-tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('logs');
              navigate('/admin/aktivitas?tab=logs', { replace: true });
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="8" y1="6" x2="21" y2="6"></line>
              <line x1="8" y1="12" x2="21" y2="12"></line>
              <line x1="8" y1="18" x2="21" y2="18"></line>
              <line x1="3" y1="6" x2="3.01" y2="6"></line>
              <line x1="3" y1="12" x2="3.01" y2="12"></line>
              <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
            Activity Audit Logs ({logs.length})
          </button>

          <button
            className={`admin-tab-btn ${activeTab === 'cards' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('cards');
              navigate('/admin/aktivitas?tab=cards', { replace: true });
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="2" y="4" width="20" height="16" rx="2"></rect>
              <line x1="2" y1="10" x2="22" y2="10"></line>
            </svg>
            Digital Business Cards Monitoring ({users.length})
          </button>
        </div>

        {/* TAB 1: REKAM JEJAK AKTIVITAS */}
        {activeTab === 'logs' && (
          <div className="logs-section">
            {/* Filter Logs */}
            <div className="admin-filter-bar">
              <div className="admin-search-field">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
                <input
                  type="text"
                  placeholder="Search activity by user name, email, or action..."
                  value={searchLog}
                  onChange={(e) => setSearchLog(e.target.value)}
                />
              </div>

              <div className="status-filter-pills">
                <button
                  className={`pill-btn ${categoryFilter === 'ALL' ? 'active' : ''}`}
                  onClick={() => setCategoryFilter('ALL')}
                >
                  All Categories
                </button>
                <button
                  className={`pill-btn ${categoryFilter === 'Business Card' ? 'active' : ''}`}
                  onClick={() => setCategoryFilter('Business Card')}
                >
                  Business Card
                </button>
                <button
                  className={`pill-btn ${categoryFilter === 'Account Access' ? 'active' : ''}`}
                  onClick={() => setCategoryFilter('Account Access')}
                >
                  Account Access
                </button>
                <button
                  className={`pill-btn ${categoryFilter === 'Authentication' ? 'active' : ''}`}
                  onClick={() => setCategoryFilter('Authentication')}
                >
                  Authentication
                </button>
                <button
                  className={`pill-btn ${categoryFilter === 'PRM Interaction' ? 'active' : ''}`}
                  onClick={() => setCategoryFilter('PRM Interaction')}
                >
                  PRM Interaction
                </button>
              </div>
            </div>

            {/* Table of Activity Logs */}
            <div className="admin-table-container">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Log ID</th>
                    <th>Time</th>
                    <th>Actor / User</th>
                    <th>Category</th>
                    <th>Completed Action</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="table-empty-state">
                        No activity found matching the filter.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs
                    .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
                    .map((log) => (
                      <tr key={log.id}>
                        <td>
                          <span className="log-id-badge">{log.id}</span>
                        </td>
                        <td>
                          <div className="log-timestamp">{log.timestamp}</div>
                        </td>
                        <td>
                          <div className="log-actor-name">{log.aktor}</div>
                          <div className="log-actor-email">{log.email}</div>
                        </td>
                        <td>
                          <span className="log-category-pill">
                            {log.kategori === 'Kartu Nama' ? 'Business Card' :
                             log.kategori === 'Autentikasi' ? 'Authentication' :
                             log.kategori === 'PRM Interaksi' ? 'PRM Interaction' :
                             log.kategori === 'Akses Akun' ? 'Account Access' : log.kategori}
                          </span>
                        </td>
                        <td>
                          <div className="log-action-text">
                            {translateLogAction(log.aksi)}
                          </div>
                        </td>
                        <td>
                          <span className={`status-badge-pill ${log.status === 'Sukses' ? 'badge-aktif' : 'badge-nonaktif'}`}>
                            <span className="dot" />
                            {log.status === 'Sukses' ? 'Success' : log.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <Pagination
                currentPage={currentPage}
                totalItems={filteredLogs.length}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        )}

        {/* TAB 2: DIGITAL BUSINESS CARD MONITORING */}
        {activeTab === 'cards' && (
          <div className="cards-monitoring-section">
            <div className="cards-monitoring-grid">
              {users
                .slice((cardsPage - 1) * CARDS_PER_PAGE, cardsPage * CARDS_PER_PAGE)
                .map((u) => {
                  const cardUrl = `${window.location.origin}/kartu/${u.slug || u.cardId || u.id}`;
                return (
                  <div key={u.id} className="card-monitor-box">
                    <div className="card-monitor-header">
                      <span className={`status-badge-pill ${u.status === 'Aktif' ? 'badge-aktif' : 'badge-nonaktif'}`}>
                        <span className="dot" />
                        Account {u.status === 'Aktif' ? 'Active' : 'Inactive'}
                      </span>
                      <span className="card-id-label">{u.id}</span>
                    </div>

                    {/* Digital Card Preview Box */}
                    <div className="card-visual-preview">
                      <div className="preview-top-stripe"></div>
                      <div className="preview-body">
                        <div className="preview-avatar">
                          {u.namaLengkap.charAt(0).toUpperCase()}
                        </div>
                        <h4 className="preview-name">{u.namaLengkap}</h4>
                        <p className="preview-role">{u.jabatan}</p>
                        <p className="preview-org">{u.instansi}</p>

                        <div className="preview-contacts">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}><EmailIcon sx={{ fontSize: 13 }} /> {u.email}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}><PhoneIcon sx={{ fontSize: 13 }} /> {u.telepon}</span>
                        </div>
                      </div>

                      {/* QR Code Container */}
                      <div className="preview-qr-row">
                        <div className="qr-wrapper-mini">
                          <QRCodeSVG value={cardUrl} size={64} level="M" />
                        </div>
                        <div className="qr-info">
                          <span className="qr-title">Digital QR Badge</span>
                          <span className="qr-desc">Scannable by guests & PRM partners</span>
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="card-monitor-actions">
                      <button
                        className="btn-open-public-card"
                        onClick={() =>
                          navigate(`/kartu/${u.slug || u.cardId || u.id}`, {
                            state: { from: '/admin/aktivitas?tab=cards' },
                          })
                        }
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                          <polyline points="15 3 21 3 21 9"></polyline>
                          <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                        View Public Card
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {users.length > CARDS_PER_PAGE && (
              <Pagination
                currentPage={cardsPage}
                totalItems={users.length}
                itemsPerPage={CARDS_PER_PAGE}
                onPageChange={(page) => setCardsPage(page)}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default AdminAktivitas;