import React from 'react';

class AdminErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan saat menampilkan halaman.',
    };
  }

  componentDidCatch(error, info) {
    console.error('AdminErrorBoundary caught an error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f8fafc',
          fontFamily: 'Poppins, sans-serif',
          padding: '2rem',
        }}>
          <div style={{
            background: '#ffffff',
            border: '1px solid #fecaca',
            borderRadius: '16px',
            padding: '2.5rem',
            maxWidth: '480px',
            textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
          }}>
            <h1 style={{ color: '#dc2626', fontSize: '1.35rem', fontWeight: 700, margin: '0 0 0.75rem' }}>
              Gagal Memuat Halaman Admin
            </h1>
            <p style={{ color: '#475569', fontSize: '0.92rem', margin: '0 0 1.5rem', lineHeight: 1.6 }}>
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '999px',
                border: 'none',
                background: '#12417D',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AdminErrorBoundary;
