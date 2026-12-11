require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const db = require('../db');

(async () => {
  try {
    const [cols] = await db.query(
      `SELECT COLUMN_NAME
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'pengguna_terdaftar'
         AND COLUMN_NAME = 'nim_nik'`
    );

    if (cols.length === 0) {
      await db.query(`ALTER TABLE pengguna_terdaftar ADD COLUMN nim_nik VARCHAR(50) NULL`);
      console.log('Kolom nim_nik ditambahkan ke tabel pengguna_terdaftar.');
    } else {
      console.log('Kolom nim_nik sudah ada di tabel pengguna_terdaftar.');
    }

    const [indexes] = await db.query(
      `SELECT INDEX_NAME
       FROM information_schema.STATISTICS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'pengguna_terdaftar'
         AND COLUMN_NAME = 'nim_nik'
         AND NON_UNIQUE = 0`
    );

    if (indexes.length === 0) {
      await db.query(`ALTER TABLE pengguna_terdaftar ADD UNIQUE KEY uq_pengguna_nim_nik (nim_nik)`);
      console.log('UNIQUE KEY uq_pengguna_nim_nik ditambahkan.');
    }

    process.exit(0);
  } catch (err) {
    console.error('Migrasi tahap 1 gagal:', err.message);
    process.exit(1);
  }
})();
