-- =====================================================================
-- Seed Data Tiruan (Fiktif) untuk smart_business_card_prm
-- Aman dijalankan ulang (INSERT IGNORE / ON DUPLICATE KEY UPDATE)
-- Password contoh (bcrypt hash dari "Password123!"):
-- $2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW
-- =====================================================================

USE smart_business_card_prm;

-- 1. Data users (6 pengguna fiktif)
INSERT INTO users (id_user, email, password, role) VALUES
  (101, 'nadia.kusuma@kampus-contoh.ac.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'pengguna'),
  (102, 'hendra.wijaya@kampus-contoh.ac.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'pengguna'),
  (103, 'ratna.permatasari@kampus-contoh.ac.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'pengguna'),
  (104, 'bagus.pratama@kampus-contoh.ac.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'pengguna'),
  (105, 'dewi.anggraini@kampus-contoh.ac.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'pengguna'),
  (106, 'fajar.nugroho@kampus-contoh.ac.id', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'pengguna')
ON DUPLICATE KEY UPDATE
  email = VALUES(email),
  role = VALUES(role);

-- 2. Data pengguna_terdaftar
INSERT INTO pengguna_terdaftar (id_user, nama, nim_nik, nomor_telepon, status_akun) VALUES
  (101, 'Dr. Nadia Kusuma, M.Kom', '198801012015042001', '081200000101', 'Aktif'),
  (102, 'Hendra Wijaya, S.T., M.Eng', '199002022018031002', '081200000102', 'Aktif'),
  (103, 'Ratna Permatasari, S.E., M.Ak', '199103032019032003', '081200000103', 'Aktif'),
  (104, 'Bagus Pratama, S.Tr.T', '199504042020121004', '081200000104', 'Aktif'),
  (105, 'Dewi Anggraini, S.Si., M.T', '198905052016042005', '081200000105', 'Aktif'),
  (106, 'Fajar Nugroho, M.Cs', '199206062019031006', '081200000106', 'Aktif')
ON DUPLICATE KEY UPDATE
  nama = VALUES(nama),
  nim_nik = VALUES(nim_nik),
  status_akun = VALUES(status_akun);

-- 3. Data kartu_nama_digital (beberapa dengan tampil_publik = 0)
INSERT INTO kartu_nama_digital (id_kartu, id_user, slug, nama_lengkap, jabatan, instansi, email, nomor_telepon, status_kartu, tampil_publik, foto) VALUES
  (101, 101, 'nadia-kusuma', 'Dr. Nadia Kusuma, M.Kom', 'Kepala Program Studi Teknik Informatika', 'Jurusan Teknik Informatika', 'nadia.kusuma@kampus-contoh.ac.id', '081200000101', 'Lengkap', 1, ''),
  (102, 102, 'hendra-wijaya', 'Hendra Wijaya, S.T., M.Eng', 'Dosen Rekayasa Perangkat Lunak', 'Jurusan Teknik Informatika', 'hendra.wijaya@kampus-contoh.ac.id', '081200000102', 'Lengkap', 1, ''),
  (103, 103, 'ratna-permatasari', 'Ratna Permatasari, S.E., M.Ak', 'Dosen Akuntansi Manajerial', 'Jurusan Manajemen Bisnis', 'ratna.permatasari@kampus-contoh.ac.id', '081200000103', 'Lengkap', 1, ''),
  (104, 104, 'bagus-pratama', 'Bagus Pratama, S.Tr.T', 'Pranata Laboratorium Pendidikan', 'Unit Laboratorium Terpadu', 'bagus.pratama@kampus-contoh.ac.id', '081200000104', 'Lengkap', 1, ''),
  (105, 105, 'dewi-anggraini', 'Dewi Anggraini, S.Si., M.T', 'Koordinator Kerjasama Industri', 'Pusat Hubungan Industri & Alumni', 'dewi.anggraini@kampus-contoh.ac.id', '081200000105', 'Lengkap', 0, ''),
  (106, 106, 'fajar-nugroho', 'Fajar Nugroho, M.Cs', 'Dosen Keamanan Siber', 'Jurusan Teknik Informatika', 'fajar.nugroho@kampus-contoh.ac.id', '081200000106', 'Lengkap', 0, '')
ON DUPLICATE KEY UPDATE
  slug = VALUES(slug),
  nama_lengkap = VALUES(nama_lengkap),
  jabatan = VALUES(jabatan),
  instansi = VALUES(instansi),
  tampil_publik = VALUES(tampil_publik);
