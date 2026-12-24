import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { addActivityLog } from '../../utils/adminStorage';
import { loginApi } from '../../services/authService';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanEmail || !cleanPassword) {
      setError('Email and password are required.');
      return;
    }

    setIsLoading(true);
    try {
      const data = await loginApi(cleanEmail, cleanPassword);
      const userRole = data.user?.role === 'admin' ? 'admin' : 'user';

      localStorage.setItem('smart_card_token', data.token);
      localStorage.setItem('smart_card_logged_role', userRole);
      localStorage.setItem(
        'smart_card_user_profile',
        JSON.stringify({
          id: data.user?.id_user,
          namaLengkap: data.user?.nama || cleanEmail,
          email: data.user?.email || cleanEmail,
          instansi: 'Politeknik Negeri Batam',
        })
      );

      addActivityLog({
        aktor: data.user?.nama || cleanEmail,
        email: cleanEmail,
        kategori: 'Autentikasi',
        aksi: `Login berhasil (${userRole})`,
        status: 'Sukses',
        statusClass: 'log-success',
      });

      if (userRole === 'admin') {
        navigate('/admin');
      } else if (data.user?.status_kartu === 'Belum Lengkap') {
        navigate('/kartu-nama');
      } else {
        navigate('/home');
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-split-page">
      {/* Aksen gradasi/glow halus di pojok kanan atas & kiri bawah */}
      <div className="login-glow login-glow-top-right" aria-hidden="true"></div>
      <div className="login-glow login-glow-bottom-left" aria-hidden="true"></div>

      <div className="login-split-card">
        {/* Kolom Kiri: Panel Highlight */}
        <div className="login-highlight-panel">
          <div className="login-highlight-copy">
            <h1 className="login-highlight-title">
              Polibatam Smart Business Card &amp; PRM
            </h1>
            <p className="login-highlight-subtitle">
              Manage your digital business cards, appointment schedules, and campus professional relationships in one integrated portal.
            </p>
          </div>

          {/* Slot Ilustrasi: dapat diganti dengan aset gambar 3D bila tersedia */}
          <div className="login-illustration-slot" aria-hidden="true">
            <svg viewBox="0 0 360 220" fill="none" xmlns="http://www.w3.org/2000/svg" className="login-illustration-svg">
              {/* Meja kerja */}
              <rect x="35" y="168" width="290" height="10" rx="5" fill="rgba(255,255,255,0.22)" />
              {/* Monitor */}
              <rect x="92" y="72" width="128" height="82" rx="10" fill="#ffffff" fillOpacity="0.95" />
              <rect x="100" y="80" width="112" height="62" rx="6" fill="#0f2f5c" />
              <rect x="110" y="92" width="46" height="8" rx="4" fill="#FF6347" />
              <rect x="110" y="106" width="84" height="6" rx="3" fill="rgba(255,255,255,0.35)" />
              <rect x="110" y="118" width="64" height="6" rx="3" fill="rgba(255,255,255,0.25)" />
              <rect x="148" y="154" width="16" height="14" fill="rgba(255,255,255,0.7)" />
              <rect x="134" y="164" width="44" height="4" rx="2" fill="rgba(255,255,255,0.85)" />
              {/* Laptop */}
              <polygon points="228,168 286,168 276,126 238,126" fill="#e2e8f0" />
              <rect x="236" y="128" width="42" height="28" rx="4" fill="#1e5ba8" />
              {/* Karakter */}
              <circle cx="184" cy="48" r="16" fill="#ffd8c2" />
              <path d="M168 46C168 36 175 30 184 30C193 30 200 36 200 46C195 40 173 40 168 46Z" fill="#0f172a" />
              <path d="M158 104C158 84 170 74 184 74C198 74 210 84 210 104V126H158V104Z" fill="#FF6347" />
              {/* Tanaman kecil */}
              <rect x="52" y="142" width="24" height="26" rx="5" fill="#ffffff" fillOpacity="0.88" />
              <path d="M64 142C64 126 52 118 48 122C44 126 54 136 64 142Z" fill="#34d399" />
              <path d="M64 142C64 122 76 114 80 118C84 122 74 134 64 142Z" fill="#10b981" />
            </svg>
          </div>
        </div>

        {/* Kolom Kanan: Form Login */}
        <div className="login-form-panel">
          <div className="login-brand-row">
            <img
              src="/src/assets/logo-poltek-putih.png"
              alt="Logo Polibatam"
              className="login-brand-emblem"
            />
            <span className="login-brand-name">SmartCard PRM</span>
          </div>

          <h2 className="login-heading">Welcome Back</h2>
          <p className="login-subtext">Sign in with your campus email account</p>

          {error && (
            <div className="auth-error-box" role="alert">
              {error}
            </div>
          )}

          <form className="login-form" onSubmit={handleLogin}>
            <div className="login-field-group">
              <label htmlFor="email" className="sr-only">Email</label>
              <input
                type="email"
                id="email"
                className="login-input"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="login-field-group">
              <label htmlFor="password" className="sr-only">Password</label>
              <div className="login-password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  className="login-input login-input-password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <VisibilityOffOutlinedIcon sx={{ fontSize: 20 }} />
                  ) : (
                    <VisibilityOutlinedIcon sx={{ fontSize: 20 }} />
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="login-submit-btn" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div className="login-back-row">
            <button type="button" className="switch-link-btn" onClick={() => navigate('/')}>
              ← Back to Homepage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;