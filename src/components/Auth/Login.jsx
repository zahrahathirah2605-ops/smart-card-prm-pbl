import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Footer from '../Footer/Footer';
import { addActivityLog } from '../../utils/adminStorage';
import { loginApi } from '../../services/authService';
import './Auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    if (!cleanEmail || !cleanPassword) {
      setError('Email dan kata sandi wajib diisi.');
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
      } else {
        navigate('/home');
      }
    } catch (err) {
      setError(err.message || 'Email atau kata sandi salah');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-brand-badge">
            <img
              src="/src/assets/logo-poltek-putih.png"
              alt="Politeknik Negeri Batam"
              className="auth-poltek-logo"
            />
            <div className="auth-brand-text">
              <span>POLITEKNIK NEGERI BATAM</span>
              <small>Smart Business Card & PRM</small>
            </div>
          </div>

          <h2 className="auth-title">System Login</h2>
          <p className="auth-subtitle">
            Enter your email and password to access your account
          </p>

          {error && <div className="auth-error-box">{error}</div>}

          <form className="auth-form" onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                placeholder="name@polibatam.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="auth-submit-btn" disabled={isLoading}>
              {isLoading ? 'Memverifikasi...' : 'Login to Account →'}
            </button>
          </form>

          <div className="auth-bottom-switch">
            <button
              type="button"
              className="switch-link-btn"
              onClick={() => navigate('/')}
            >
              ← Back to Homepage
            </button>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Login;
