require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const db = require('../db');

const COLUMNS = [
  { name: 'instagram', def: 'VARCHAR(150) NULL' },
  { name: 'twitter_x', def: 'VARCHAR(150) NULL' },
  { name: 'facebook', def: 'VARCHAR(150) NULL' },
  { name: 'linkedin', def: 'VARCHAR(150) NULL' },
  { name: 'portofolio', def: 'VARCHAR(255) NULL' },
  { name: 'bio', def: 'TEXT NULL' },
];

(async () => {
  try {
    const [existing] = await db.query(
      `SELECT COLUMN_NAME
       FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'kartu_nama_digital'`
    );
    const existingSet = new Set(existing.map((c) => c.COLUMN_NAME));

    for (const col of COLUMNS) {
      if (!existingSet.has(col.name)) {
        await db.query(`ALTER TABLE kartu_nama_digital ADD COLUMN ${col.name} ${col.def}`);
        console.log(`Kolom ${col.name} ditambahkan ke kartu_nama_digital.`);
      }
    }

    console.log('Migrasi kolom sosial media selesai.');
    process.exit(0);
  } catch (err) {
    console.error('Migrasi sosial media gagal:', err.message);
    process.exit(1);
  }
})();
