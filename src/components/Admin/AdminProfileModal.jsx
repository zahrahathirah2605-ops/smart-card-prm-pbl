import React, { useState, useEffect } from 'react';
import { ambilKartuSayaApi } from '../../services/kartuService';
import './AdminProfileModal.css';

const AdminProfileModal = ({ onClose }) => {
  const [profile, setProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('smart_card_logged_user') || '{}');
      return {
        nama: saved.nama || saved.namaLengkap || 'Administrator',
        email: saved.email || '-',
        jabatan: 'Administrator',
        telepon: saved.telepon || saved.nomor_telepon || '-',
        instansi: 'Politeknik Negeri Batam',
      };
    } catch {
      return {
        nama: 'Administrator',
        email: '-',
        jabatan: 'Administrator',
        telepon: '-',
        instansi: 'Politeknik Negeri Batam',
      };
    }
  });

  useEffect(() => {
    let isMounted = true;
    ambilKartuSayaApi()
      .then((data) => {
        if (!isMounted || !data) return;
        setProfile((prev) => ({
          nama: data.namaLengkap || prev.nama,
          email: data.email || prev.email,
          jabatan: data.jabatan || 'Administrator',
          telepon: data.telepon || prev.telepon,
          instansi: data.instansi || 'Politeknik Negeri Batam',
        }));
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-header">
          <div className="admin-modal-header-left">
            <div className="admin-avatar-badge">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.3">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <div>
              <h3 className="admin-modal-title">Administrator Profile</h3>
              <p className="admin-modal-sub">Current administrator account information</p>
            </div>
          </div>
          <button className="admin-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="admin-profile-form">
          <div className="form-group-modal">
            <label>Administrator Name</label>
            <input type="text" value={profile.nama} disabled />
          </div>

          <div className="form-group-modal">
            <label>Admin Access Email</label>
            <input type="email" value={profile.email} disabled />
            <span className="input-hint">Official system email for administrator login rights</span>
          </div>

          <div className="modal-row-grid">
            <div className="form-group-modal">
              <label>Role / Position</label>
              <input type="text" value={profile.jabatan} disabled />
            </div>
            <div className="form-group-modal">
              <label>Phone Number</label>
              <input type="text" value={profile.telepon} disabled />
            </div>
          </div>

          <div className="form-group-modal">
            <label>Organization / Campus</label>
            <input type="text" value={profile.instansi} disabled />
          </div>

          <div className="admin-modal-actions">
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfileModal;
