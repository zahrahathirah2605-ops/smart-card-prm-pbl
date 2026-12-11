import React from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

/**
 * Route protection wrapper to isolate internal pages from unauthorized or visitor access.
 * Allowed roles: 'user' | 'admin'
 */
const ProtectedRoute = ({ children, allowedRoles = ['user', 'admin'] }) => {
  const navigate = useNavigate();
  const loggedRole = localStorage.getItem('smart_card_logged_role');
  const token = localStorage.getItem('smart_card_token');

  if (!loggedRole || !token) {
    // Belum login: arahkan ke halaman login
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(loggedRole)) {
    // Sudah login, tetapi peran tidak diizinkan (misal: user non-admin membuka /admin)
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        fontFamily: 'Poppins, sans-serif',
        background: '#f8fafc',
        textAlign: 'center'
      }}>
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '2.5rem',
          maxWidth: '460px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
        }}>
          <h1 style={{ color: '#dc2626', fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.75rem' }}>
            Akses Tidak Diizinkan
          </h1>
          <p style={{ color: '#475569', fontSize: '0.95rem', margin: '0 0 1.5rem', lineHeight: 1.6 }}>
            Anda tidak memiliki izin untuk mengakses halaman ini. Halaman ini hanya dapat diakses oleh Administrator.
          </p>
          <button
            type="button"
            onClick={() => navigate(loggedRole === 'admin' ? '/admin' : '/home')}
            style={{
              padding: '0.75rem 1.5rem',
              borderRadius: '999px',
              border: 'none',
              background: '#12417D',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer',
              fontFamily: 'inherit'
            }}
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
