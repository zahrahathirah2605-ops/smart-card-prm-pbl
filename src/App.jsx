import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage/LandingPage';
import Login from './components/Auth/Login';
import Home from './components/Home/Home';
import KartuNama from './components/KartuNama/KartuNama';
import PreviewKartu from './components/KartuNama/PreviewKartu';
import PublicCard from './components/PublicCard/PublicCard';
import ScanQR from './components/ScanQR/ScanQR';
import CariPegawai from './components/CariPegawai/CariPegawai';
import JanjiTemu from './components/JanjiTemu/JanjiTemu';
import JadwalPertemuan from './components/JanjiTemu/JadwalPertemuan';
import RiwayatPRM from './components/RiwayatPRM/RiwayatPRM';

// Admin Components
import AdminHome from './components/Admin/AdminHome';
import AdminPengguna from './components/Admin/AdminPengguna';
import AdminAktivitas from './components/Admin/AdminAktivitas';
import AdminKartu from './components/Admin/AdminKartu';
import AdminTambahPengguna from './components/Admin/AdminTambahPengguna';

import ProtectedRoute from './components/Auth/ProtectedRoute';
import AdminErrorBoundary from './components/Common/AdminErrorBoundary';
import { NotificationProvider } from './context/NotificationContext';
import KelolaPRM from './components/KelolaPRM/KelolaPRM';
import KontakRelasi from './components/KontakRelasi/KontakRelasi';
import TambahKontakEksternal from './components/KontakRelasi/TambahKontakEksternal';
import Profile from './components/Profile/Profile';
import './App.css';

function App() {
  return (
    <NotificationProvider>
    <Router>
      <Routes>
        {/* Public Visitor Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cari" element={<CariPegawai />} />
        <Route path="/card/:id" element={<AdminErrorBoundary><PublicCard /></AdminErrorBoundary>} />
        <Route path="/kartu/:slug" element={<AdminErrorBoundary><PublicCard /></AdminErrorBoundary>} />
        <Route path="/scan" element={<ScanQR />} />
        <Route path="/janji-temu/:id" element={<JanjiTemu />} />

        {/* Protected User Routes (Require Authentication) */}
        <Route
          path="/home"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kartu-nama"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <KartuNama />
            </ProtectedRoute>
          }
        />
        <Route
          path="/preview-kartu"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <PreviewKartu />
            </ProtectedRoute>
          }
        />
        <Route
          path="/jadwal-prm"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <JadwalPertemuan />
            </ProtectedRoute>
          }
        />
        <Route
          path="/riwayat-prm"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <RiwayatPRM />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kelola-prm"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <KelolaPRM />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kontak-relasi"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <KontakRelasi />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kontak-relasi/eksternal/create"
          element={
            <ProtectedRoute allowedRoles={['user', 'admin']}>
              <TambahKontakEksternal />
            </ProtectedRoute>
          }
        />

        {/* Protected Admin Routes */}
        <Route
          path="/admin/kartu"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminErrorBoundary><AdminKartu /></AdminErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminErrorBoundary>
                <AdminHome />
              </AdminErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/pengguna"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminErrorBoundary>
                <AdminPengguna />
              </AdminErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/aktivitas"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminErrorBoundary>
                <AdminAktivitas />
              </AdminErrorBoundary>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/tambah-pengguna"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminErrorBoundary>
                <AdminTambahPengguna />
              </AdminErrorBoundary>
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
    </NotificationProvider>
  );
}

export default App;