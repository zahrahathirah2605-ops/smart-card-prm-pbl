require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const db = require('../db');

const email = process.argv[2] || process.env.ADMIN_EMAIL;
const password = process.argv[3] || process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error('Penggunaan: node scripts/buat-admin.js <email> <kata-sandi>');
  console.error('Atau atur variabel environment ADMIN_EMAIL dan ADMIN_PASSWORD.');
  process.exit(1);
}

(async () => {
  try {
    const hash = await bcrypt.hash(password, 10);
    const cleanEmail = email.trim().toLowerCase();
    const [result] = await db.query(
      `INSERT INTO users (email, password, role)
       VALUES (?, ?, 'admin')
       ON DUPLICATE KEY UPDATE password = VALUES(password), role = 'admin'`,
      [cleanEmail, hash]
    );
    const adminId = result.insertId || (
      await db.query(`SELECT id_user FROM users WHERE LOWER(email) = ? LIMIT 1`, [cleanEmail])
    )[0][0].id_user;

    await db.query(
      `INSERT IGNORE INTO pengguna_terdaftar (id_user, nama, nomor_telepon, status_akun)
       VALUES (?, 'Administrator', '-', 'Aktif')`,
      [adminId]
    );
    await db.query(
      `INSERT IGNORE INTO kartu_nama_digital (id_user, slug, nama_lengkap, jabatan, instansi, email, status_kartu, tampil_publik)
       VALUES (?, ?, 'Administrator', 'Administrator', 'Politeknik Negeri Batam', ?, 'Lengkap', 0)`,
      [adminId, `admin-${adminId}`, cleanEmail]
    );
    console.log(`Akun admin untuk ${cleanEmail} berhasil dibuat/diperbarui.`);
    process.exit(0);
  } catch (err) {
    console.error('Gagal membuat akun admin:', err.message);
    process.exit(1);
  }
})();
