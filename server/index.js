require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db = require('./db');
const { verifikasiToken, hanyaAdmin } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 10, // Maksimal 10 percobaan per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' }
});

// Endpoint login internal (email + password)
app.post('/api/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const [rows] = await db.query(
      `SELECT u.id_user, u.email, u.password, u.role, p.nama, p.status_akun, k.status_kartu
       FROM users u
       LEFT JOIN pengguna_terdaftar p ON u.id_user = p.id_user
       LEFT JOIN kartu_nama_digital k ON u.id_user = k.id_user
       WHERE LOWER(u.email) = ?
       LIMIT 1`,
      [cleanEmail]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(String(password), user.password || '');
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.status_akun === 'Nonaktif') {
      return res.status(403).json({ error: 'Your account is inactive. Please contact the Administrator.' });
    }

    const token = jwt.sign(
      { id_user: user.id_user, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    await catatLog(user.id_user, 'login', `Successful login (${user.email})`);

    res.json({
      token,
      user: {
        id_user: user.id_user,
        email: user.email,
        role: user.role,
        status_kartu: user.status_kartu || 'Belum Lengkap',
        nama: user.nama || (user.role === 'admin' ? 'Administrator' : user.email),
        status_akun: user.status_akun || 'Aktif'
      }
    });
  } catch (err) {
    console.error('Error POST /api/login:', err);
    res.status(500).json({ error: 'A server error occurred during login.' });
  }
});

// Endpoint tes: memastikan server dan database terhubung
app.get('/api/tes-db', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT 1 AS ok');
    res.json({ status: 'terhubung', rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to connect to the database.' });
  }
});

let fotoColumnChecked = false;
async function ensureFotoLongTextColumn() {
  if (fotoColumnChecked) return;
  try {
    const [cols] = await db.query(
      `SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kartu_nama_digital' AND COLUMN_NAME = 'foto'`
    );
    if (cols.length > 0 && String(cols[0].DATA_TYPE).toLowerCase() !== 'longtext') {
      await db.query(`ALTER TABLE kartu_nama_digital MODIFY COLUMN foto LONGTEXT NULL`);
    }
    fotoColumnChecked = true;
  } catch (err) {
    console.error('Gagal memastikan kolom foto LONGTEXT:', err.message);
  }
}

// Endpoint publik: cari kartu pegawai/dosen yang tampil_publik = 1 & role = 'pengguna' (tanpa Admin & tanpa data sensitif)
app.get('/api/publik/kartu', async (req, res) => {
  try {
    const cari = (req.query.cari || '').trim();
    const like = `%${cari}%`;
    const [rows] = await db.query(
      `SELECT k.id_kartu, k.slug, k.nama_lengkap, k.jabatan, k.instansi, k.foto, k.tampil_publik
       FROM kartu_nama_digital k
       INNER JOIN users u ON k.id_user = u.id_user
       INNER JOIN pengguna_terdaftar p ON k.id_user = p.id_user
       WHERE k.tampil_publik = 1
         AND k.status_kartu = 'Lengkap'
         AND u.role = 'pengguna'
         AND p.status_akun = 'Aktif'
         AND (? = '' OR k.nama_lengkap LIKE ? OR k.instansi LIKE ? OR k.jabatan LIKE ?)
       ORDER BY k.nama_lengkap ASC`,
      [cari, like, like, like]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error GET /api/publik/kartu:', err);
    res.status(500).json({ error: 'Failed to load card list.' });
  }
});

// Endpoint publik: ambil detail satu kartu berdasarkan slug (hanya tampil_publik = 1 & role = 'pengguna')
app.get('/api/publik/kartu/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const [rows] = await db.query(
      `SELECT k.id_kartu, k.slug, k.nama_lengkap, k.jabatan, k.instansi, k.email, k.nomor_telepon,
              k.foto, k.tampil_publik, k.instagram, k.twitter_x, k.facebook, k.linkedin, k.portofolio, k.bio
       FROM kartu_nama_digital k
       INNER JOIN users u ON k.id_user = u.id_user
       INNER JOIN pengguna_terdaftar p ON k.id_user = p.id_user
       WHERE k.slug = ? AND k.tampil_publik = 1 AND k.status_kartu = 'Lengkap' AND u.role = 'pengguna' AND p.status_akun = 'Aktif'
       LIMIT 1`,
      [slug]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Card not found.' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('Error GET /api/publik/kartu/:slug:', err);
    res.status(500).json({ error: 'Failed to load card details.' });
  }
});

// Endpoint internal: ambil kartu milik pengguna yang sedang login
app.get('/api/kartu-saya', verifikasiToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT k.id_kartu, k.id_user, k.slug, k.nama_lengkap, k.jabatan, k.instansi, k.email, k.nomor_telepon, k.foto,
              k.instagram, k.twitter_x, k.facebook, k.linkedin, k.portofolio, k.bio, k.tampil_publik,
              p.nim_nik
       FROM kartu_nama_digital k
       LEFT JOIN pengguna_terdaftar p ON k.id_user = p.id_user
       WHERE k.id_user = ?
       LIMIT 1`,
      [req.user.id_user]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Card is not available yet.' });
    }
    const r = rows[0];
    res.json({
      id: r.slug || String(r.id_kartu),
      slug: r.slug || String(r.id_kartu),
      namaLengkap: r.nama_lengkap || '',
      nimNik: r.nim_nik || '',
      jabatan: r.jabatan || '',
      instansi: r.instansi || '',
      email: r.email || '',
      telepon: r.nomor_telepon || '',
      photoUrl: r.foto || '',
      tampilPublik: Boolean(r.tampil_publik),
      instagram: r.instagram || '',
      twitterX: r.twitter_x || '',
      facebook: r.facebook || '',
      linkedin: r.linkedin || '',
      portofolio: r.portofolio || '',
      bio: r.bio || '',
    });
  } catch (err) {
    console.error('Error GET /api/kartu-saya:', err);
    res.status(500).json({ error: 'Failed to load your business card.' });
  }
});

// Endpoint internal: simpan perubahan kartu milik pengguna yang sedang login (hanya milik req.user.id_user)
app.put('/api/kartu-saya', verifikasiToken, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await ensureFotoLongTextColumn();
    const {
      namaLengkap, jabatan, instansi, email, telepon, photoUrl,
      instagram = '', twitterX = '', facebook = '', linkedin = '', portofolio = '', bio = '', tampilPublik
    } = req.body || {};
    const cleanNama = String(namaLengkap || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanNama) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }
    if (cleanEmail) {
      const [emailDup] = await conn.query(
        `SELECT id_user FROM users WHERE LOWER(email) = ? AND id_user <> ? LIMIT 1`,
        [cleanEmail, req.user.id_user]
      );
      if (emailDup.length > 0) {
        return res.status(409).json({ error: `Email "${cleanEmail}" is already registered.` });
      }
    }

    const newSlug = slugify(cleanNama) || `kartu-${req.user.id_user}`;
    const tampil = tampilPublik === false ? 0 : 1;

    await conn.beginTransaction();

    if (cleanEmail) {
      await conn.query(
        `UPDATE users SET email = ? WHERE id_user = ?`,
        [cleanEmail, req.user.id_user]
      );
    }

    await conn.query(
      `UPDATE kartu_nama_digital
       SET slug = ?, nama_lengkap = ?, jabatan = ?, instansi = ?, email = ?, nomor_telepon = ?, foto = ?,
           instagram = ?, twitter_x = ?, facebook = ?, linkedin = ?, portofolio = ?, bio = ?,
           tampil_publik = ?, status_kartu = 'Lengkap'
       WHERE id_user = ?`,
      [
        newSlug,
        cleanNama,
        jabatan || '',
        instansi || '',
        cleanEmail,
        telepon || '',
        photoUrl || '',
        instagram,
        twitterX,
        facebook,
        linkedin,
        portofolio,
        bio,
        tampil,
        req.user.id_user,
      ]
    );

    await conn.commit();

    const updatedEmail = cleanEmail || req.user.email;
    const newToken = jwt.sign(
      { id_user: req.user.id_user, email: updatedEmail, role: req.user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    await catatLog(req.user.id_user, 'edit_kartu', `Updated digital business card (${cleanNama})`);

    res.json({
      id: newSlug,
      slug: newSlug,
      namaLengkap: cleanNama,
      jabatan: jabatan || '',
      instansi: instansi || '',
      email: updatedEmail,
      telepon: telepon || '',
      photoUrl: photoUrl || '',
      instagram,
      twitterX,
      facebook,
      linkedin,
      portofolio,
      bio,
      tampilPublik: Boolean(tampil),
      token: newToken,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error('Error PUT /api/kartu-saya:', err);
    res.status(500).json({ error: 'Failed to save your business card.' });
  } finally {
    conn.release();
  }
});

// =====================================================================
// ENDPOINT ADMIN (Dilindungi verifikasiToken & hanyaAdmin)
// =====================================================================

const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

// Pemeta satu tempat untuk entitas Pengguna Admin (DB -> properti Frontend)
const mapAdminUserRow = (row) => ({
  id: String(row.id_user),
  namaLengkap: row.nama || row.email,
  email: row.email,
  nimNik: row.nim_nik || '-',
  telepon: row.nomor_telepon || '-',
  role: row.role === 'admin' ? 'Admin' : 'Pengguna',
  status: row.status_akun === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
  instansi: row.instansi || 'Politeknik Negeri Batam',
  jabatan: row.jabatan || 'Staf Akademik',
  cardId: row.slug || '',
  tanggalDibuat: row.tanggal_dibuat
    ? new Date(row.tanggal_dibuat).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '-',
});

// GET /api/admin/statistik
app.get('/api/admin/statistik', verifikasiToken, hanyaAdmin, async (req, res) => {
  try {
    const [[userStats]] = await db.query(
      `SELECT COUNT(*) AS totalPengguna,
              SUM(CASE WHEN p.status_akun = 'Aktif' THEN 1 ELSE 0 END) AS penggunaAktif,
              SUM(CASE WHEN p.status_akun = 'Nonaktif' THEN 1 ELSE 0 END) AS penggunaNonaktif
       FROM users u
       LEFT JOIN pengguna_terdaftar p ON u.id_user = p.id_user`
    );
    const [[cardStats]] = await db.query(`SELECT COUNT(*) AS totalKartuDigital FROM kartu_nama_digital`);
    const [[prmStats]] = await db.query(`SELECT COUNT(*) AS totalInteraksiPRM FROM janji_pertemuan`);

    res.json({
      totalPengguna: Number(userStats.totalPengguna || 0),
      penggunaAktif: Number(userStats.penggunaAktif || 0),
      penggunaNonaktif: Number(userStats.penggunaNonaktif || 0),
      totalKartuDigital: Number(cardStats.totalKartuDigital || 0),
      totalInteraksiPRM: Number(prmStats.totalInteraksiPRM || 0),
      totalAktivitas: 0,
    });
  } catch (err) {
    console.error('Error GET /api/admin/statistik:', err);
    res.status(500).json({ error: 'Failed to load admin statistics.' });
  }
});

// GET /api/admin/pengguna (daftar pengguna, pencarian opsional, tanpa password)
app.get('/api/admin/pengguna', verifikasiToken, hanyaAdmin, async (req, res) => {
  try {
    const cari = (req.query.cari || '').trim();
    const like = `%${cari}%`;
    const [rows] = await db.query(
      `SELECT u.id_user, u.email, u.role,
              p.nama, p.nim_nik, p.nomor_telepon, p.status_akun,
              k.slug, k.jabatan, k.instansi, k.tanggal_dibuat
       FROM users u
       LEFT JOIN pengguna_terdaftar p ON u.id_user = p.id_user
       LEFT JOIN kartu_nama_digital k ON u.id_user = k.id_user
       WHERE (? = '' OR u.email LIKE ? OR p.nama LIKE ? OR p.nim_nik LIKE ? OR k.instansi LIKE ?)
       ORDER BY u.id_user DESC`,
      [cari, like, like, like, like]
    );
    res.json(rows.map(mapAdminUserRow));
  } catch (err) {
    console.error('Error GET /api/admin/pengguna:', err);
    res.status(500).json({ error: 'Failed to load user list.' });
  }
});

// POST /api/admin/pengguna (buat akun baru + baris kartu di kartu_nama_digital)
app.post('/api/admin/pengguna', verifikasiToken, hanyaAdmin, async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { namaLengkap, email, password, nimNik, role, instansi, jabatan, telepon, status } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanNama = String(namaLengkap || '').trim();
    const rawPassword = String(password || '').trim();

    if (!cleanEmail || !cleanNama || !rawPassword) {
      return res.status(400).json({ error: 'Full name, email, and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const [existing] = await conn.query(
      `SELECT id_user FROM users WHERE LOWER(email) = ? LIMIT 1`,
      [cleanEmail]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: `Email "${cleanEmail}" is already registered.` });
    }

    const cleanNimNik = nimNik ? String(nimNik).trim() : null;
    if (cleanNimNik) {
      const [nimCheck] = await conn.query(
        `SELECT id_user FROM pengguna_terdaftar WHERE nim_nik = ? LIMIT 1`,
        [cleanNimNik]
      );
      if (nimCheck.length > 0) {
        return res.status(409).json({ error: `NIM/NIK "${cleanNimNik}" is already registered.` });
      }
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const dbRole = role === 'Admin' || role === 'admin' ? 'admin' : 'pengguna';
    const dbStatus = status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
    const cleanInstansi = String(instansi || 'Politeknik Negeri Batam').trim();
    const cleanJabatan = String(jabatan || 'Staf Akademik').trim();
    const cleanTelepon = String(telepon || '-').trim();

    await conn.beginTransaction();

    const [userResult] = await conn.query(
      `INSERT INTO users (email, password, role) VALUES (?, ?, ?)`,
      [cleanEmail, hashedPassword, dbRole]
    );
    const newUserId = userResult.insertId;

    await conn.query(
      `INSERT INTO pengguna_terdaftar (id_user, nama, nim_nik, nomor_telepon, status_akun) VALUES (?, ?, ?, ?, ?)`,
      [newUserId, cleanNama, cleanNimNik, cleanTelepon, dbStatus]
    );

    const baseSlug = slugify(cleanNama) || `kartu-${newUserId}`;
    const [slugCheck] = await conn.query(
      `SELECT id_kartu FROM kartu_nama_digital WHERE slug = ? LIMIT 1`,
      [baseSlug]
    );
    const finalSlug = slugCheck.length > 0 ? `${baseSlug}-${newUserId}` : baseSlug;

    await conn.query(
      `INSERT INTO kartu_nama_digital (id_user, slug, nama_lengkap, jabatan, instansi, email, nomor_telepon, status_kartu, tampil_publik)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Belum Lengkap', 0)`,
      [newUserId, finalSlug, cleanNama, cleanJabatan, cleanInstansi, cleanEmail, cleanTelepon]
    );

    await conn.commit();

    await catatLog(req.user.id_user, 'buat_akun', `Admin created a new account (${cleanEmail})`);

    res.status(201).json(
      mapAdminUserRow({
        id_user: newUserId,
        email: cleanEmail,
        role: dbRole,
        nama: cleanNama,
        nim_nik: cleanNimNik,
        nomor_telepon: cleanTelepon,
        status_akun: dbStatus,
        slug: finalSlug,
        jabatan: cleanJabatan,
        instansi: cleanInstansi,
        tanggal_dibuat: new Date(),
      })
    );
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error('Error POST /api/admin/pengguna:', err);
    res.status(500).json({ error: 'Failed to add new user.' });
  } finally {
    conn.release();
  }
});

// PUT /api/admin/pengguna/:id (ubah data/peran/status; password hanya diubah jika diisi)
app.put('/api/admin/pengguna/:id', verifikasiToken, hanyaAdmin, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const { namaLengkap, email, password, role, instansi, jabatan, telepon, status } = req.body || {};

    const [targetRows] = await db.query(
      `SELECT id_user, role FROM users WHERE id_user = ? LIMIT 1`,
      [targetId]
    );
    if (targetRows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const dbRole = role === 'Admin' || role === 'admin' ? 'admin' : 'pengguna';
    const dbStatus = status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';

    // Cegah admin menonaktifkan atau menurunkan peran dirinya sendiri / admin terakhir
    if (targetRows[0].role === 'admin' && (dbStatus === 'Nonaktif' || dbRole !== 'admin')) {
      if (req.user.id_user === targetId) {
        return res.status(400).json({ error: 'Admin cannot deactivate or change their own role.' });
      }
      const [adminCount] = await db.query(
        `SELECT COUNT(*) AS total FROM users WHERE role = 'admin'`
      );
      if (adminCount[0].total <= 1) {
        return res.status(400).json({ error: 'Cannot deactivate or demote the last admin.' });
      }
    }

    const cleanEmail = email ? String(email).trim().toLowerCase() : undefined;
    if (password && String(password).trim().length > 0) {
      const hashed = await bcrypt.hash(String(password).trim(), 10);
      await db.query(
        `UPDATE users SET email = COALESCE(?, email), role = ?, password = ? WHERE id_user = ?`,
        [cleanEmail, dbRole, hashed, targetId]
      );
    } else {
      await db.query(
        `UPDATE users SET email = COALESCE(?, email), role = ? WHERE id_user = ?`,
        [cleanEmail, dbRole, targetId]
      );
    }

    await db.query(
      `UPDATE pengguna_terdaftar
       SET nama = COALESCE(?, nama),
           nomor_telepon = COALESCE(?, nomor_telepon),
           status_akun = ?
       WHERE id_user = ?`,
      [namaLengkap ? String(namaLengkap).trim() : null, telepon || null, dbStatus, targetId]
    );

    await db.query(
      `UPDATE kartu_nama_digital
       SET nama_lengkap = COALESCE(?, nama_lengkap),
           jabatan = COALESCE(?, jabatan),
           instansi = COALESCE(?, instansi),
           email = COALESCE(?, email),
           nomor_telepon = COALESCE(?, nomor_telepon)
       WHERE id_user = ?`,
      [
        namaLengkap ? String(namaLengkap).trim() : null,
        jabatan || null,
        instansi || null,
        cleanEmail || null,
        telepon || null,
        targetId
      ]
    );

    await catatLog(req.user.id_user, 'ubah_akun', `Admin updated account #${targetId} (${cleanEmail || namaLengkap || '-'}) - Status: ${dbStatus}`);

    res.json({ id_user: targetId, email: cleanEmail, role: dbRole, nama: namaLengkap, status_akun: dbStatus });
  } catch (err) {
    console.error('Error PUT /api/admin/pengguna/:id:', err);
    res.status(500).json({ error: 'Failed to update user data.' });
  }
});

// DELETE /api/admin/pengguna/:id (hapus akun; cegah hapus diri sendiri atau admin terakhir)
app.delete('/api/admin/pengguna/:id', verifikasiToken, hanyaAdmin, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.user.id_user === targetId) {
      return res.status(400).json({ error: 'Admin cannot delete their own account.' });
    }

    const [targetRows] = await db.query(
      `SELECT id_user, role FROM users WHERE id_user = ? LIMIT 1`,
      [targetId]
    );
    if (targetRows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (targetRows[0].role === 'admin') {
      const [adminCount] = await db.query(
        `SELECT COUNT(*) AS total FROM users WHERE role = 'admin'`
      );
      if (adminCount[0].total <= 1) {
        return res.status(400).json({ error: 'Cannot delete the last admin.' });
      }
    }

    await db.query(`DELETE FROM users WHERE id_user = ?`, [targetId]);
    await catatLog(req.user.id_user, 'hapus_akun', `Admin deleted user account #${targetId}`);
    res.json({ message: 'User account deleted successfully.' });
  } catch (err) {
    console.error('Error DELETE /api/admin/pengguna/:id:', err);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

// =====================================================================
// ENDPOINT JANJI TEMU (MEET-01: Pengajuan oleh Pengunjung tanpa Login)
// =====================================================================

const kirimNotifikasiJanjiTemu = async (penerimaUserId, dataJanji) => {
  // Placeholder service notifikasi internal (siap disambungkan ke email/tabel notifikasi)
  console.log(
    `[NOTIFIKASI PRM] Janji temu baru (#${dataJanji.id_janji}) untuk user #${penerimaUserId} pada ${dataJanji.tanggal_pertemuan} ${dataJanji.waktu_pertemuan}`
  );
};

const formatDateLocalYMD = (val) => {
  if (!val) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const match = String(val).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : String(val).slice(0, 10);
};

const parseJakartaDateTime = (dateStr, timeStr = '23:59') => {
  const cleanDate = formatDateLocalYMD(dateStr);
  if (!cleanDate) return null;
  const cleanTime = String(timeStr || '23:59').trim().slice(0, 5);
  const dt = new Date(`${cleanDate}T${cleanTime}:00+07:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

app.post('/api/janji-temu', async (req, res) => {
  try {
    const {
      namaLengkap,
      email,
      telepon,
      tanggal,
      jam,
      alasan,
      targetId,
      tipePertemuan = 'Online',
      sumber = 'qr',
    } = req.body || {};

    const cleanNama = String(namaLengkap || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanTelepon = String(telepon || '').trim();
    const cleanTanggal = String(tanggal || '').trim();
    const cleanJam = String(jam || '').trim();
    const cleanAlasan = String(alasan || '').trim();
    const cleanTarget = String(targetId || '').trim();

    if (!cleanNama || !cleanEmail || !cleanTelepon || !cleanTanggal || !cleanJam || !cleanAlasan || !cleanTarget) {
      return res.status(400).json({
        error: 'All required fields (full name, email, phone number, date, time, reason, and target) must be filled in.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }

    if (cleanTelepon.replace(/\D/g, '').length < 8) {
      return res.status(400).json({ error: 'Phone / WhatsApp number must be at least 8 digits.' });
    }

    const timeNormalized = cleanJam.length === 5 ? `${cleanJam}:00` : cleanJam;
    const requestedDateTime = parseJakartaDateTime(cleanTanggal, timeNormalized);
    if (!requestedDateTime || requestedDateTime.getTime() <= Date.now()) {
      return res.status(400).json({
        error: 'Appointment cannot be scheduled for a past date or time. Please select a future date and time.',
      });
    }

    // Cari pengguna internal tujuan yang berstatus Aktif & role = 'pengguna' (Admin tidak bisa diajukan janji temu)
    const [targetRows] = await db.query(
      `SELECT k.id_user, k.nama_lengkap, p.status_akun
       FROM kartu_nama_digital k
       INNER JOIN pengguna_terdaftar p ON k.id_user = p.id_user
       INNER JOIN users u ON k.id_user = u.id_user
       WHERE (k.slug = ? OR CAST(k.id_kartu AS CHAR) = ? OR CAST(k.id_user AS CHAR) = ?)
         AND p.status_akun = 'Aktif'
         AND u.role = 'pengguna'
       LIMIT 1`,
      [cleanTarget, cleanTarget, cleanTarget]
    );

    if (!targetRows || targetRows.length === 0) {
      return res.status(404).json({ error: 'Appointment recipient not found.' });
    }

    const targetUser = targetRows[0];
    const [insertResult] = await db.query(
      `INSERT INTO janji_pertemuan
        (id_user, nama_pengunjung, email_pengunjung, nomor_telepon_pengunjung, tanggal_pertemuan, waktu_pertemuan, alasan_pertemuan, status, alasan_keputusan)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Menunggu Konfirmasi', NULL)`,
      [
        targetUser.id_user,
        cleanNama,
        cleanEmail,
        cleanTelepon,
        cleanTanggal,
        timeNormalized,
        cleanAlasan,
      ]
    );

    const created = {
      id: `PRM-${insertResult.insertId}`,
      id_janji: insertResult.insertId,
      id_user: targetUser.id_user,
      tujuan: targetUser.nama_lengkap,
      pemohon: cleanNama,
      emailPemohon: cleanEmail,
      teleponPemohon: cleanTelepon,
      date: cleanTanggal,
      jam: timeNormalized,
      tipePertemuan,
      sumber,
      alasanLengkap: cleanAlasan,
      status: 'Menunggu Konfirmasi',
    };

    await kirimNotifikasiJanjiTemu(targetUser.id_user, {
      id_janji: insertResult.insertId,
      tanggal_pertemuan: cleanTanggal,
      waktu_pertemuan: timeNormalized,
    });

    await catatLog(null, 'ajukan_janji', `Visitor (${cleanNama}) requested an appointment with ${targetUser.nama_lengkap}`);

    res.status(201).json(created);
  } catch (err) {
    console.error('Error POST /api/janji-temu:', err);
    res.status(500).json({ error: 'A server error occurred while saving the appointment.' });
  }
});

const mapJanjiRow = (row) => {
  const dateStr = formatDateLocalYMD(row.tanggal_pertemuan);
  const timeStr = String(row.waktu_pertemuan || '').slice(0, 5);
  const uiStatus =
    row.status === 'Disetujui'
      ? 'Accepted'
      : row.status === 'Ditolak'
        ? 'Declined'
        : 'Pending Confirmation';
  const statusClass =
    row.status === 'Disetujui'
      ? 'status-selesai'
      : row.status === 'Ditolak'
        ? 'status-ditolak'
        : 'status-ulang';

  return {
    id: String(row.id_janji),
    id_janji: row.id_janji,
    permintaan: `Appointment request: ${(row.alasan_pertemuan || '').slice(0, 45)}...`,
    pemohon: row.nama_pengunjung,
    emailPemohon: row.email_pengunjung,
    teleponPemohon: row.nomor_telepon_pengunjung,
    date: dateStr,
    jam: timeStr,
    alasanLengkap: row.alasan_pertemuan,
    status: uiStatus,
    statusClass,
    alasanRespon: row.alasan_keputusan || '',
    createdAt: row.tanggal_pengajuan,
  };
};

// GET /api/janji-temu (ambil janji temu masuk milik pengguna yang sedang login)
app.get('/api/janji-temu', verifikasiToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id_janji, id_user, nama_pengunjung, email_pengunjung, nomor_telepon_pengunjung,
              tanggal_pertemuan, waktu_pertemuan, alasan_pertemuan, status, alasan_keputusan, tanggal_pengajuan
       FROM janji_pertemuan
       WHERE id_user = ?
       ORDER BY tanggal_pengajuan DESC`,
      [req.user.id_user]
    );
    res.json(rows.map(mapJanjiRow));
  } catch (err) {
    console.error('Error GET /api/janji-temu:', err);
    res.status(500).json({ error: 'Failed to load appointment list.' });
  }
});

// PATCH /api/janji-temu/:id (MEET-03: Setuju / Tolak janji temu)
app.patch('/api/janji-temu/:id', verifikasiToken, async (req, res) => {
  try {
    const idJanji = Number(req.params.id);
    const { status, alasanRespon, alasan_keputusan } = req.body || {};

    const dbStatus =
      status === 'Accepted' || status === 'Disetujui'
        ? 'Disetujui'
        : status === 'Declined' || status === 'Ditolak'
          ? 'Ditolak'
          : null;

    if (!dbStatus) {
      return res.status(400).json({ error: 'Decision status must be Accepted or Declined.' });
    }

    const [rows] = await db.query(
      `SELECT id_janji, id_user, status, tanggal_pertemuan, waktu_pertemuan FROM janji_pertemuan WHERE id_janji = ? LIMIT 1`,
      [idJanji]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Appointment not found.' });
    }
    if (rows[0].id_user !== req.user.id_user) {
      return res.status(403).json({ error: 'You do not have permission to process this appointment.' });
    }
    if (rows[0].status !== 'Menunggu Konfirmasi') {
      return res.status(409).json({ error: `This appointment has already been processed (${rows[0].status}).` });
    }

    const tglStr = formatDateLocalYMD(rows[0].tanggal_pertemuan);
    const jamStr = String(rows[0].waktu_pertemuan || '23:59').slice(0, 5);
    const apptDateTime = parseJakartaDateTime(tglStr, jamStr);
    if (apptDateTime && apptDateTime.getTime() <= Date.now()) {
      return res.status(400).json({ error: 'This appointment date has already passed and can no longer be processed.' });
    }

    const rawAlasan = alasan_keputusan !== undefined ? alasan_keputusan : alasanRespon;
    const cleanAlasan = rawAlasan && String(rawAlasan).trim() !== '' ? String(rawAlasan).trim() : null;

    await db.query(
      `UPDATE janji_pertemuan SET status = ?, alasan_keputusan = ? WHERE id_janji = ? AND id_user = ?`,
      [dbStatus, cleanAlasan, idJanji, req.user.id_user]
    );

    await catatLog(req.user.id_user, 'proses_janji', `Processed appointment #${idJanji} as ${dbStatus === 'Disetujui' ? 'Accepted' : 'Declined'}`);

    res.json({ id: String(idJanji), status: dbStatus === 'Disetujui' ? 'Accepted' : 'Declined', alasanRespon: cleanAlasan || '' });
  } catch (err) {
    console.error('Error PATCH /api/janji-temu/:id:', err);
    res.status(500).json({ error: 'Failed to update appointment status.' });
  }
});

// =====================================================================
// PRM-01: Relationship Contacts (kontak_relasi)
// =====================================================================
let asalColumnChecked = false;
async function ensureKontakAsalColumn() {
  if (asalColumnChecked) return;
  try {
    const [cols] = await db.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kontak_relasi' AND COLUMN_NAME = 'asal'`
    );
    if (cols.length === 0) {
      await db.query(`ALTER TABLE kontak_relasi ADD COLUMN asal VARCHAR(50) NULL DEFAULT 'PRM History'`);
    }
    asalColumnChecked = true;
  } catch (err) {
    console.error('Gagal memastikan kolom asal pada kontak_relasi:', err.message);
  }
}

let kartuFisikColumnChecked = false;
async function ensureKartuFisikLongText() {
  if (kartuFisikColumnChecked) return;
  try {
    const [cols] = await db.query(
      `SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kartu_fisik' AND COLUMN_NAME = 'gambar_kartu'`
    );
    if (cols.length > 0 && String(cols[0].DATA_TYPE).toLowerCase() !== 'longtext') {
      await db.query(`ALTER TABLE kartu_fisik MODIFY COLUMN gambar_kartu LONGTEXT NULL`);
    }
    kartuFisikColumnChecked = true;
  } catch (err) {
    console.error('Gagal memastikan kolom gambar_kartu LONGTEXT:', err.message);
  }
}

app.get('/api/kontak', verifikasiToken, async (req, res) => {
  try {
    await ensureKontakAsalColumn();
    await ensureKartuFisikLongText();
    const [rows] = await db.query(
      `SELECT k.id_kontak AS id, k.nama_relasi AS nama, k.perusahaan, k.jabatan, k.email,
              k.nomor_telepon AS telepon, k.asal, k.tanggal_disimpan,
              kf.gambar_kartu AS foto_kartu, kf.catatan AS catatan_pertemuan
       FROM kontak_relasi k
       LEFT JOIN kartu_fisik kf ON k.id_kontak = kf.id_kontak
       WHERE k.id_user = ?
       ORDER BY k.tanggal_disimpan DESC`,
      [req.user.id_user]
    );
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    console.error('Error GET /api/kontak:', err);
    res.status(500).json({ error: 'Failed to load relationship contacts.' });
  }
});

app.post('/api/kontak', verifikasiToken, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await ensureKontakAsalColumn();
    await ensureKartuFisikLongText();
    const nama = String(req.body.nama || req.body.nama_relasi || '').trim();
    const perusahaan = String(req.body.perusahaan || '').trim() || null;
    const jabatan = String(req.body.jabatan || '').trim() || null;
    const email = String(req.body.email || '').trim() || null;
    const telepon = String(req.body.telepon || req.body.nomor_telepon || '').trim() || null;
    const asal = String(req.body.asal || '').trim() || 'PRM History';
    const fotoKartu = req.body.foto_kartu ? String(req.body.foto_kartu) : null;
    const catatan = req.body.catatan ? String(req.body.catatan).trim() : null;

    if (!nama) {
      return res.status(400).json({ error: 'Contact name is required.' });
    }

    const dupQuery = email
      ? `SELECT id_kontak FROM kontak_relasi WHERE id_user = ? AND (LOWER(TRIM(email)) = LOWER(?) OR LOWER(TRIM(nama_relasi)) = LOWER(?)) LIMIT 1`
      : `SELECT id_kontak FROM kontak_relasi WHERE id_user = ? AND LOWER(TRIM(nama_relasi)) = LOWER(?) LIMIT 1`;
    const dupParams = email ? [req.user.id_user, email, nama] : [req.user.id_user, nama];
    const [existing] = await conn.query(dupQuery, dupParams);

    if (existing.length > 0) {
      return res.status(409).json({ error: `Contact "${nama}" already exists in your Relationship Contacts.` });
    }

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO kontak_relasi (id_user, nama_relasi, perusahaan, jabatan, email, nomor_telepon, asal)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id_user, nama, perusahaan, jabatan, email, telepon, asal]
    );

    if (fotoKartu || catatan) {
      await conn.query(
        `INSERT INTO kartu_fisik (id_kontak, nama_pemilik, gambar_kartu, catatan)
         VALUES (?, ?, ?, ?)`,
        [result.insertId, nama, fotoKartu, catatan]
      );
    }

    await conn.commit();

    await catatLog(req.user.id_user, 'simpan_kontak', `Saved relationship contact (${nama}) - ${asal}`);

    res.status(201).json({
      id: result.insertId,
      nama,
      perusahaan,
      jabatan,
      email,
      telepon,
      asal,
      foto_kartu: fotoKartu,
      catatan_pertemuan: catatan,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    console.error('Error POST /api/kontak:', err);
    res.status(500).json({ error: 'Failed to save relationship contact.' });
  } finally {
    conn.release();
  }
});

app.delete('/api/kontak/:id', verifikasiToken, async (req, res) => {
  try {
    const idKontak = Number(req.params.id);
    if (!Number.isInteger(idKontak) || idKontak <= 0) {
      return res.status(400).json({ error: 'Invalid contact ID.' });
    }

    const [result] = await db.query(
      `DELETE FROM kontak_relasi WHERE id_kontak = ? AND id_user = ?`,
      [idKontak, req.user.id_user]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Contact not found or does not belong to you.' });
    }

    await catatLog(req.user.id_user, 'hapus_kontak', `Deleted relationship contact #${idKontak}`);
    res.json({ message: 'Contact deleted successfully.', id: idKontak });
  } catch (err) {
    console.error('Error DELETE /api/kontak/:id:', err);
    res.status(500).json({ error: 'Failed to delete relationship contact.' });
  }
});

app.put('/api/ubah-password', verifikasiToken, async (req, res) => {
  try {
    const oldPassword = String(req.body?.oldPassword || '').trim();
    const newPassword = String(req.body?.newPassword || '').trim();

    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const [rows] = await db.query(
      `SELECT id_user, password FROM users WHERE id_user = ? LIMIT 1`,
      [req.user.id_user]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    const isMatch = await bcrypt.compare(oldPassword, rows[0].password || '');
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.query(
      `UPDATE users SET password = ? WHERE id_user = ?`,
      [hashedNewPassword, req.user.id_user]
    );

    await catatLog(req.user.id_user, 'ubah_password', `Updated account password`);

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Error PUT /api/ubah-password:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

app.get('/api/admin/kartu', verifikasiToken, hanyaAdmin, async (req, res) => {
  try {
    const cari = String(req.query.cari || '').trim();
    const like = `%${cari}%`;
    const [rows] = await db.query(
      `SELECT k.id_kartu AS id, k.id_user, k.slug, k.nama_lengkap AS namaLengkap,
              k.jabatan, k.instansi, k.email, k.nomor_telepon AS telepon,
              k.status_kartu AS statusKartu, k.tampil_publik AS tampilPublik,
              u.role, p.status_akun AS statusAkun
       FROM kartu_nama_digital k
       INNER JOIN users u ON k.id_user = u.id_user
       LEFT JOIN pengguna_terdaftar p ON k.id_user = p.id_user
       WHERE k.status_kartu = 'Lengkap'
         AND (? = '' OR k.nama_lengkap LIKE ? OR k.email LIKE ? OR k.instansi LIKE ? OR k.jabatan LIKE ?)
       ORDER BY k.id_kartu DESC`,
      [cari, like, like, like, like]
    );
    res.json(Array.isArray(rows) ? rows.map((r) => ({ ...r, tampilPublik: Boolean(r.tampilPublik) })) : []);
  } catch (err) {
    console.error('Error GET /api/admin/kartu:', err);
    res.status(500).json({ error: 'Failed to load digital business cards.' });
  }
});

app.patch('/api/admin/kartu/:id', verifikasiToken, hanyaAdmin, async (req, res) => {
  try {
    const idKartu = Number(req.params.id);
    if (!Number.isInteger(idKartu) || idKartu <= 0) {
      return res.status(400).json({ error: 'Invalid card ID.' });
    }
    const tampilPublik = req.body?.tampilPublik ? 1 : 0;
    const [result] = await db.query(
      `UPDATE kartu_nama_digital SET tampil_publik = ? WHERE id_kartu = ?`,
      [tampilPublik, idKartu]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Card not found.' });
    }
    await catatLog(req.user.id_user, 'ubah_visibilitas_kartu', `Admin changed card #${idKartu} visibility to ${tampilPublik ? 'Visible' : 'Hidden'}`);

    res.json({ id: idKartu, tampilPublik: Boolean(tampilPublik) });
  } catch (err) {
    console.error('Error PATCH /api/admin/kartu/:id:', err);
    res.status(500).json({ error: 'Failed to update card visibility status.' });
  }
});

async function catatLog(idUser, aktivitas, keterangan) {
  try {
    await db.query(
      `INSERT INTO log_aktivitas (id_user, aktivitas, keterangan) VALUES (?, ?, ?)`,
      [idUser || null, String(aktivitas).slice(0, 100), keterangan || null]
    );
    await db.query(
      `DELETE FROM log_aktivitas
       WHERE id_log NOT IN (
         SELECT id_log FROM (
           SELECT id_log FROM log_aktivitas ORDER BY waktu DESC, id_log DESC LIMIT 25
         ) AS recent_logs
       )`
    );
  } catch (err) {
    console.error('Gagal mencatat log_aktivitas:', err.message);
  }
}

app.get('/api/admin/aktivitas', verifikasiToken, hanyaAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT l.id_log AS id, l.id_user, l.aktivitas, l.keterangan, l.waktu,
              COALESCE(p.nama, u.email, 'System / Visitor') AS aktor,
              COALESCE(u.email, '') AS email
       FROM log_aktivitas l
       LEFT JOIN users u ON l.id_user = u.id_user
       LEFT JOIN pengguna_terdaftar p ON l.id_user = p.id_user
       ORDER BY l.waktu DESC, l.id_log DESC
       LIMIT 25`
    );
    res.json(Array.isArray(rows) ? rows : []);
  } catch (err) {
    console.error('Error GET /api/admin/aktivitas:', err);
    res.status(500).json({ error: 'Failed to load activity logs.' });
  }
});

app.listen(process.env.PORT, () => {
  console.log('Server jalan di port', process.env.PORT);
});