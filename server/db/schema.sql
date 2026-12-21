-- =====================================================================
-- Database  : smart_business_card_prm
-- Proyek    : Smart Business Card dan Professional Relationship Management (PRM)
-- Sumber    : Class diagram + User Story (PBL)
-- DBMS      : MySQL 8 / MariaDB 10.4+ (engine InnoDB)
-- =====================================================================

DROP DATABASE IF EXISTS smart_business_card_prm;
CREATE DATABASE smart_business_card_prm
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE smart_business_card_prm;

-- ---------------------------------------------------------------------
-- 1. users  (class User + subclass Admin)
--    Admin tidak punya atribut sendiri di class diagram, jadi Admin
--    cukup dibedakan lewat kolom role. Akun dibuat oleh Admin (ADM-03).
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id_user     INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    email       VARCHAR(100)  NOT NULL,
    password    VARCHAR(255)  NOT NULL COMMENT 'simpan dalam bentuk hash (bcrypt), minimal 8 karakter sebelum di-hash',
    role        ENUM('admin', 'pengguna') NOT NULL DEFAULT 'pengguna',
    PRIMARY KEY (id_user),
    UNIQUE KEY uq_users_email (email)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 2. pengguna_terdaftar  (subclass PenggunaTerdaftar dari User)
--    Relasi 1:1 dengan users. Dihapus otomatis saat akun dihapus.
-- ---------------------------------------------------------------------
CREATE TABLE pengguna_terdaftar (
    id_user         INT UNSIGNED  NOT NULL,
    nama            VARCHAR(100)  NOT NULL,
    nim_nik         VARCHAR(50)   NULL,
    nomor_telepon   VARCHAR(20)   NULL,
    status_akun     ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
    PRIMARY KEY (id_user),
    UNIQUE KEY uq_pengguna_nim_nik (nim_nik),
    CONSTRAINT fk_pengguna_users
        FOREIGN KEY (id_user) REFERENCES users (id_user)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 3. kartu_nama_digital  (class KartuNamaDigital)
--    Relasi "Memiliki": satu pengguna memiliki satu kartu (UNIQUE).
--    Kartu ikut terhapus saat akun dihapus (ADM-01).
-- ---------------------------------------------------------------------
CREATE TABLE kartu_nama_digital (
    id_kartu            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    id_user             INT UNSIGNED  NOT NULL,
    slug                VARCHAR(120)  NULL,
    nama_lengkap        VARCHAR(100)  NOT NULL,
    jabatan             VARCHAR(100)  NULL,
    instansi            VARCHAR(150)  NULL,
    email               VARCHAR(100)  NULL,
    nomor_telepon       VARCHAR(20)   NULL,
    alamat              VARCHAR(255)  NULL,
    qr_code             VARCHAR(255)  NULL COMMENT 'path/URL gambar QR Code, dibuat otomatis saat kartu diterbitkan',
    -- Mengikuti state machine KartuNamaDigital: kartu terbentuk saat Admin mendaftarkan
    -- akun (baru berisi nama dan email) = 'Belum Lengkap', lalu pemilik melengkapi
    -- datanya = 'Lengkap'. State "Nonaktif" tidak disimpan di sini, tetapi diambil dari
    -- pengguna_terdaftar.status_akun. State "Sedang Diedit" hanya ada di aplikasi.
    status_kartu        ENUM('Belum Lengkap', 'Lengkap') NOT NULL DEFAULT 'Belum Lengkap',
    tampil_publik       TINYINT(1)    NOT NULL DEFAULT 1,
    -- Dari user story CRD-01 (dipakai tim, perlu ditambahkan ke class diagram):
    foto                VARCHAR(255)  NULL,
    tautan_media_sosial VARCHAR(255)  NULL,
    instagram           VARCHAR(150)  NULL,
    twitter_x           VARCHAR(150)  NULL,
    facebook            VARCHAR(150)  NULL,
    linkedin            VARCHAR(150)  NULL,
    portofolio          VARCHAR(255)  NULL,
    bio                 TEXT          NULL,
    tanggal_dibuat      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    tanggal_diperbarui  DATETIME      NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id_kartu),
    UNIQUE KEY uq_kartu_user (id_user),
    UNIQUE KEY uq_kartu_slug (slug),
    CONSTRAINT fk_kartu_pengguna
        FOREIGN KEY (id_user) REFERENCES pengguna_terdaftar (id_user)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 4. kontak_relasi  (class KontakRelasi)
--    Relasi "Menyimpan": satu pengguna menyimpan banyak kontak (PRM-01).
-- ---------------------------------------------------------------------
CREATE TABLE kontak_relasi (
    id_kontak         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    id_user           INT UNSIGNED  NOT NULL COMMENT 'pemilik daftar PRM',
    nama_relasi       VARCHAR(100)  NOT NULL,
    perusahaan        VARCHAR(150)  NULL,
    jabatan           VARCHAR(100)  NULL,
    email             VARCHAR(100)  NULL,
    nomor_telepon     VARCHAR(20)   NULL,
    alamat            VARCHAR(255)  NULL,
    tanggal_disimpan  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_kontak),
    KEY idx_kontak_user (id_user),
    CONSTRAINT fk_kontak_pengguna
        FOREIGN KEY (id_user) REFERENCES pengguna_terdaftar (id_user)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 5. kartu_fisik  (class KartuFisik)
--    Terhubung ke KontakRelasi (PRM-02). Satu kontak boleh punya lebih
--    dari satu kartu fisik; tambahkan UNIQUE (id_kontak) jika ingin 1:1.
-- ---------------------------------------------------------------------
CREATE TABLE kartu_fisik (
    id_kartu_fisik  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    id_kontak       INT UNSIGNED  NOT NULL,
    nama_pemilik    VARCHAR(100)  NOT NULL,
    gambar_kartu    VARCHAR(255)  NOT NULL COMMENT 'path/URL gambar kartu fisik yang diunggah',
    catatan         TEXT          NULL,
    tanggal_upload  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_kartu_fisik),
    KEY idx_kartu_fisik_kontak (id_kontak),
    CONSTRAINT fk_kartu_fisik_kontak
        FOREIGN KEY (id_kontak) REFERENCES kontak_relasi (id_kontak)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 6. janji_pertemuan  (class JanjiPertemuan)
--    Relasi "Menerima": satu pengguna menerima banyak janji temu.
--    Diajukan Pengunjung (tanpa login), jadi data pengunjung disimpan
--    langsung di tabel ini (MEET-01, MEET-03).
-- ---------------------------------------------------------------------
CREATE TABLE janji_pertemuan (
    id_janji                    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    id_user                     INT UNSIGNED  NOT NULL COMMENT 'Pengguna Internal penerima janji temu',
    nama_pengunjung             VARCHAR(100)  NOT NULL,
    email_pengunjung            VARCHAR(100)  NOT NULL,
    nomor_telepon_pengunjung    VARCHAR(20)   NOT NULL,
    tanggal_pertemuan           DATE          NOT NULL,
    waktu_pertemuan             TIME          NOT NULL,
    alasan_pertemuan            VARCHAR(255)  NOT NULL,
    status                      ENUM('Menunggu Konfirmasi', 'Disetujui', 'Ditolak')
                                NOT NULL DEFAULT 'Menunggu Konfirmasi',
    -- Alasan Pengguna Internal saat menyetujui/menolak (MEET-03). Wajib diisi saat
    -- janji diproses, dan masih NULL selama status 'Menunggu Konfirmasi' (lihat CHECK).
    -- Perlu ditambahkan ke class diagram JanjiPertemuan.
    alasan_keputusan            TEXT          NULL,
    tanggal_pengajuan           DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_janji),
    KEY idx_janji_user_status (id_user, status),
    KEY idx_janji_tanggal (tanggal_pertemuan),
    -- Alasan Pengunjung wajib diisi dan tidak boleh kosong (MEET-01)
    CONSTRAINT chk_alasan_pertemuan
        CHECK (CHAR_LENGTH(TRIM(alasan_pertemuan)) > 0),
    -- Alasan Pengguna Internal wajib diisi saat Disetujui/Ditolak (MEET-03),
    -- dan harus kosong selama masih Menunggu Konfirmasi
    CONSTRAINT chk_alasan_keputusan CHECK (
        (status = 'Menunggu Konfirmasi' AND alasan_keputusan IS NULL)
        OR (status IN ('Disetujui', 'Ditolak')
            AND alasan_keputusan IS NOT NULL
            AND CHAR_LENGTH(TRIM(alasan_keputusan)) > 0)
    ),
    CONSTRAINT fk_janji_pengguna
        FOREIGN KEY (id_user) REFERENCES pengguna_terdaftar (id_user)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 7. log_aktivitas  (user story ADM-04, dipakai Admin)
--    Mencatat aktivitas sistem untuk halaman log dan statistik Admin.
--    Belum ada di class diagram, jadi tambahkan class LogAktivitas
--    (idLog, idUser, aktivitas, keterangan, waktu) agar konsisten.
-- ---------------------------------------------------------------------
CREATE TABLE log_aktivitas (
    id_log      INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    id_user     INT UNSIGNED  NULL COMMENT 'NULL jika pelaku sudah dihapus atau pengunjung',
    aktivitas   VARCHAR(100)  NOT NULL COMMENT 'contoh: login, buat_akun, ubah_status_akun, hapus_akun, buat_kartu, edit_kartu, ajukan_janji, proses_janji, simpan_kontak',
    keterangan  TEXT          NULL,
    waktu       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_log),
    KEY idx_log_waktu (waktu),
    KEY idx_log_user (id_user),
    KEY idx_log_aktivitas (aktivitas),
    CONSTRAINT fk_log_users
        FOREIGN KEY (id_user) REFERENCES users (id_user)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB;

-- =====================================================================
-- DATA CONTOH (opsional, untuk uji coba)
-- Catatan: kolom password di bawah hanya placeholder. Pada aplikasi
-- sebenarnya isi dengan hash (misalnya bcrypt dari Laravel/Node).
-- =====================================================================
INSERT INTO users (email, password, role) VALUES
    ('admin@polibatam.ac.id',  '$2y$10$PLACEHOLDER_HASH_ADMIN', 'admin'),
    ('dosen1@polibatam.ac.id', '$2y$10$PLACEHOLDER_HASH_USER1', 'pengguna'),
    ('dosen2@polibatam.ac.id', '$2y$10$PLACEHOLDER_HASH_USER2', 'pengguna');

INSERT INTO pengguna_terdaftar (id_user, nama, nomor_telepon, status_akun) VALUES
    (2, 'Dosen Satu', '081200000001', 'Aktif'),
    (3, 'Dosen Dua',  '081200000002', 'Nonaktif');

-- Kartu Dosen Satu sudah dilengkapi pemilik; kartu Dosen Dua baru berisi nama dan email dari Admin
INSERT INTO kartu_nama_digital
    (id_user, nama_lengkap, jabatan, instansi, email, nomor_telepon, qr_code, status_kartu) VALUES
    (2, 'Dosen Satu', 'Dosen', 'Politeknik Negeri Batam', 'dosen1@polibatam.ac.id', '081200000001', 'qr/dosen1.png', 'Lengkap');
INSERT INTO kartu_nama_digital (id_user, nama_lengkap, email) VALUES
    (3, 'Dosen Dua', 'dosen2@polibatam.ac.id');

INSERT INTO kontak_relasi (id_user, nama_relasi, perusahaan, jabatan, email, nomor_telepon) VALUES
    (2, 'Siti Rahma', 'PT Contoh Batam', 'Manajer HRD', 'siti@contoh.co.id', '081300000001');

INSERT INTO kartu_fisik (id_kontak, nama_pemilik, gambar_kartu, catatan) VALUES
    (1, 'Siti Rahma', 'uploads/kartu_siti.jpg', 'Bertemu di seminar industri');

INSERT INTO janji_pertemuan
    (id_user, nama_pengunjung, email_pengunjung, nomor_telepon_pengunjung,
     tanggal_pertemuan, waktu_pertemuan, alasan_pertemuan) VALUES
    (2, 'Siti', 'siti@contoh.co.id', '081300000001', '2026-12-20', '10:00:00', 'Diskusi kerja sama');

INSERT INTO log_aktivitas (id_user, aktivitas, keterangan) VALUES
    (1, 'buat_akun',    'Admin membuat akun dosen1@polibatam.ac.id'),
    (2, 'login',        'Login berhasil'),
    (2, 'buat_kartu',   'Kartu nama digital diterbitkan'),
    (NULL, 'ajukan_janji', 'Pengunjung (Siti) mengajukan janji temu kepada Dosen Satu');

-- =====================================================================
-- CONTOH QUERY YANG BERKAITAN DENGAN FITUR
-- =====================================================================
-- ADM-03: Admin mendaftarkan akun, kartu terbentuk dengan status 'Belum Lengkap'
--   INSERT INTO users (email, password, role) VALUES ('dosen3@polibatam.ac.id', '<hash>', 'pengguna');
--   INSERT INTO pengguna_terdaftar (id_user, nama) VALUES (LAST_INSERT_ID(), 'Dosen Tiga');
--   INSERT INTO kartu_nama_digital (id_user, nama_lengkap, email)
--   VALUES (LAST_INSERT_ID(), 'Dosen Tiga', 'dosen3@polibatam.ac.id');
-- CRD-01: pemilik melengkapi data kartu
--   UPDATE kartu_nama_digital
--   SET jabatan = 'Dosen', instansi = 'Politeknik Negeri Batam', status_kartu = 'Lengkap'
--   WHERE id_user = 4;
-- MEET-03: setujui atau tolak janji temu (alasan_keputusan wajib diisi)
--   UPDATE janji_pertemuan
--   SET status = 'Disetujui', alasan_keputusan = 'Jadwal sesuai, silakan datang ke ruang dosen'
--   WHERE id_janji = 1;
--   UPDATE janji_pertemuan
--   SET status = 'Ditolak', alasan_keputusan = 'Jadwal bentrok dengan kuliah'
--   WHERE id_janji = 1;
-- (CHECK constraint membutuhkan MySQL 8.0.16+ atau MariaDB 10.2.1+)
-- ADM-01: nonaktifkan / aktifkan akun
--   UPDATE pengguna_terdaftar SET status_akun = 'Nonaktif' WHERE id_user = 2;
-- ADM-01: hapus akun (kartu, kontak, dan janji ikut terhapus)
--   DELETE FROM users WHERE id_user = 2;
-- AUTH-01: tolak login akun nonaktif
--   SELECT u.id_user FROM users u
--   LEFT JOIN pengguna_terdaftar p ON p.id_user = u.id_user
--   WHERE u.email = 'dosen1@polibatam.ac.id'
--     AND (u.role = 'admin' OR p.status_akun = 'Aktif');
-- ADM-04: log aktivitas terbaru beserta nama pelaku
--   SELECT l.waktu, COALESCE(p.nama, 'Pengunjung/Admin') AS pelaku, l.aktivitas, l.keterangan
--   FROM log_aktivitas l
--   LEFT JOIN pengguna_terdaftar p ON p.id_user = l.id_user
--   ORDER BY l.waktu DESC LIMIT 50;
-- ADM-04: statistik penggunaan aplikasi
--   SELECT status, COUNT(*) AS jumlah FROM janji_pertemuan GROUP BY status;
--   SELECT aktivitas, COUNT(*) AS jumlah FROM log_aktivitas GROUP BY aktivitas;
--   SELECT status_akun, COUNT(*) AS jumlah FROM pengguna_terdaftar GROUP BY status_akun;
--   SELECT COUNT(*) AS total_kartu FROM kartu_nama_digital;
