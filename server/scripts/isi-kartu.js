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
  let penggunaDitambah = 0;
  let kartuDitambah = 0;
  let slugDiisi = 0;

  try {
    const [users] = await db.query(
      `SELECT u.id_user, u.email, u.role, p.nama, p.nomor_telepon
       FROM users u
       LEFT JOIN pengguna_terdaftar p ON u.id_user = p.id_user
       ORDER BY u.id_user ASC`
    );

    const [existingCards] = await db.query(
      `SELECT id_kartu, id_user, slug FROM kartu_nama_digital`
    );
    const cardByUser = new Map(existingCards.map((c) => [c.id_user, c]));
    const usedSlugs = new Set(
      existingCards
        .map((c) => (c.slug ? String(c.slug).trim().toLowerCase() : ''))
        .filter(Boolean)
    );

    const generateUniqueSlug = (nama, idUser) => {
      const base = slugify(nama) || `kartu-${idUser}`;
      let candidate = base;
      let counter = 2;
      while (usedSlugs.has(candidate)) {
        candidate = `${base}-${counter}`;
        counter += 1;
      }
      usedSlugs.add(candidate);
      return candidate;
    };

    for (const u of users) {
      const fallbackName = u.nama || u.email.split('@')[0] || `Pengguna ${u.id_user}`;

      // Pastikan ada baris di pengguna_terdaftar
      if (!u.nama) {
        await db.query(
          `INSERT IGNORE INTO pengguna_terdaftar (id_user, nama, nomor_telepon, status_akun)
           VALUES (?, ?, '-', 'Aktif')`,
          [u.id_user, fallbackName]
        );
        penggunaDitambah += 1;
      }

      const existingCard = cardByUser.get(u.id_user);
      if (!existingCard) {
        const slug = generateUniqueSlug(fallbackName, u.id_user);
        await db.query(
          `INSERT INTO kartu_nama_digital (id_user, slug, nama_lengkap, jabatan, instansi, email, nomor_telepon, status_kartu, tampil_publik)
           VALUES (?, ?, ?, ?, 'Politeknik Negeri Batam', ?, ?, 'Belum Lengkap', 1)`,
          [
            u.id_user,
            slug,
            fallbackName,
            u.role === 'admin' ? 'Administrator' : 'Civitas Akademika',
            u.email,
            u.nomor_telepon || '-',
          ]
        );
        kartuDitambah += 1;
      } else if (!existingCard.slug || String(existingCard.slug).trim() === '') {
        const slug = generateUniqueSlug(fallbackName, u.id_user);
        await db.query(
          `UPDATE kartu_nama_digital SET slug = ?, tampil_publik = 1 WHERE id_kartu = ?`,
          [slug, existingCard.id_kartu]
        );
        slugDiisi += 1;
      }
    }

    console.log('Sinkronisasi kartu selesai:');
    console.log('- Baris pengguna_terdaftar ditambahkan:', penggunaDitambah);
    console.log('- Baris kartu_nama_digital ditambahkan:', kartuDitambah);
    console.log('- Slug kosong yang diisi:', slugDiisi);
    process.exit(0);
  } catch (err) {
    console.error('Gagal mengisi kartu:', err.message);
    process.exit(1);
  }
})();
