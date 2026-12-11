require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const db = require('../db');

const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

(async () => {
  let kolomDitambah = [];
  let jumlahSlugDiisi = 0;
  let uniqueDitambah = false;

  try {
    // 1. Cek kolom yang sudah ada di kartu_nama_digital
    const [cols] = await db.query(
      `SELECT COLUMN_NAME
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'kartu_nama_digital'
         AND COLUMN_NAME IN ('slug', 'tampil_publik')`
    );
    const existingCols = new Set(cols.map((c) => c.COLUMN_NAME));

    if (!existingCols.has('slug')) {
      await db.query(`ALTER TABLE kartu_nama_digital ADD COLUMN slug VARCHAR(120) NULL`);
      kolomDitambah.push('slug');
    }

    if (!existingCols.has('tampil_publik')) {
      await db.query(
        `ALTER TABLE kartu_nama_digital ADD COLUMN tampil_publik TINYINT(1) NOT NULL DEFAULT 1`
      );
      kolomDitambah.push('tampil_publik');
    }

    // 2. Ambil semua baris untuk mengisi slug yang masih kosong
    const [rows] = await db.query(
      `SELECT id_kartu, id_user, nama_lengkap, slug FROM kartu_nama_digital ORDER BY id_kartu ASC`
    );

    const usedSlugs = new Set(
      rows
        .map((r) => (r.slug ? String(r.slug).trim().toLowerCase() : ''))
        .filter(Boolean)
    );

    for (const row of rows) {
      if (row.slug && String(row.slug).trim() !== '') continue;

      const base = slugify(row.nama_lengkap) || `kartu-${row.id_user}`;
      let candidate = base;
      let counter = 2;
      while (usedSlugs.has(candidate)) {
        candidate = `${base}-${counter}`;
        counter += 1;
      }

      usedSlugs.add(candidate);
      await db.query(`UPDATE kartu_nama_digital SET slug = ? WHERE id_kartu = ?`, [
        candidate,
        row.id_kartu,
      ]);
      jumlahSlugDiisi += 1;
    }

    // 3. Tambahkan UNIQUE KEY pada slug jika belum ada
    const [indexes] = await db.query(
      `SELECT INDEX_NAME
       FROM information_schema.STATISTICS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'kartu_nama_digital'
         AND COLUMN_NAME = 'slug'
         AND NON_UNIQUE = 0`
    );

    if (indexes.length === 0) {
      await db.query(`ALTER TABLE kartu_nama_digital ADD UNIQUE KEY uq_kartu_slug (slug)`);
      uniqueDitambah = true;
    }

    console.log('Migrasi kartu_nama_digital selesai:');
    console.log('- Kolom ditambahkan:', kolomDitambah.length ? kolomDitambah.join(', ') : 'tidak ada (sudah ada)');
    console.log('- Jumlah slug diisi:', jumlahSlugDiisi);
    console.log('- UNIQUE KEY pada slug:', uniqueDitambah ? 'ditambahkan' : 'sudah ada');
    process.exit(0);
  } catch (err) {
    console.error('Migrasi gagal:', err.message);
    process.exit(1);
  }
})();
