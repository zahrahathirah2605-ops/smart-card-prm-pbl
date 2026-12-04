import { saveAppointment } from '../utils/cardStorage';
import { getAdminUsers, updateAdminUser } from '../utils/adminStorage';

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

const slugify = (text = '') =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const mapUserToCard = (u) => {
  const slug = u.cardId || slugify(u.namaLengkap) || u.id;
  return {
    id: u.id,
    slug,
    nama: u.namaLengkap,
    namaLengkap: u.namaLengkap,
    jabatan: u.jabatan || 'Civitas Akademika',
    unit: u.instansi || 'Politeknik Negeri Batam',
    instansi: u.instansi || 'Politeknik Negeri Batam',
    foto: u.cardProfile?.photoUrl || '',
    photoUrl: u.cardProfile?.photoUrl || '',
    tampilPublik: u.tampilPublik !== false,
    bio: u.cardProfile?.bio || `${u.namaLengkap} bertugas sebagai ${u.jabatan || 'Civitas Akademika'} di ${u.instansi || 'Politeknik Negeri Batam'}.`,
    telepon: u.telepon || '',
    email: u.email || '',
    linkedin: u.cardProfile?.linkedin || '',
    instagram: u.cardProfile?.instagram || '',
    twitterX: u.cardProfile?.twitterX || '',
    facebook: u.cardProfile?.facebook || '',
    portofolio: u.cardProfile?.portofolio || '',
  };
};

/**
 * Mengambil seluruh daftar pengguna/kartu dari satu sumber data (adminStorage).
 */
export const daftarPengguna = () => {
  return getAdminUsers();
};

/**
 * Memperbarui data pengguna di admin sekaligus menyinkronkan data kartu publiknya.
 */
export const perbaruiPengguna = (id, data) => {
  const updated = updateAdminUser(id, data);
  if (updated) {
    try {
      const allCardsRaw = localStorage.getItem('smart_card_all_cards');
      const allCards = allCardsRaw ? JSON.parse(allCardsRaw) : {};
      const slug = updated.cardId || slugify(updated.namaLengkap) || updated.id;
      allCards[slug] = {
        ...(allCards[slug] || {}),
        id: slug,
        namaLengkap: updated.namaLengkap,
        jabatan: updated.jabatan,
        instansi: updated.instansi,
        telepon: updated.telepon,
        email: updated.email,
        tampilPublik: updated.tampilPublik !== false,
      };
      localStorage.setItem('smart_card_all_cards', JSON.stringify(allCards));
    } catch (e) {
      console.warn('Gagal menyinkronkan smart_card_all_cards:', e);
    }
  }
  return updated;
};

/**
 * Mencari kartu pegawai/dosen yang tampil secara publik (tampilPublik === true).
 * Nantinya akan digantikan oleh: GET /api/publik/kartu?cari=...
 */
export const cariKartu = async (kata = '') => {
  await delay(250);
  const query = (kata || '').trim().toLowerCase();

  const users = daftarPengguna();
  const publicCards = users
    .filter((u) => u.tampilPublik !== false && u.status !== 'Nonaktif')
    .map(mapUserToCard);

  if (!query) {
    return publicCards;
  }

  return publicCards.filter(
    (item) =>
      item.nama.toLowerCase().includes(query) ||
      item.unit.toLowerCase().includes(query) ||
      item.jabatan.toLowerCase().includes(query)
  );
};

/**
 * Mengambil detail kartu berdasarkan slug (untuk akses link langsung /kartu/:slug atau QR).
 * Nantinya akan digantikan oleh: GET /api/publik/kartu/:slug
 */
export const ambilKartuBySlug = async (slug) => {
  await delay(200);
  if (!slug) return null;

  const normalizedSlug = slug.trim().toLowerCase();
  const users = daftarPengguna();
  const foundUser = users.find((u) => {
    const userSlug = (u.cardId || slugify(u.namaLengkap) || '').toLowerCase();
    return userSlug === normalizedSlug || (u.id && u.id.toLowerCase() === normalizedSlug);
  });

  if (foundUser) {
    return mapUserToCard(foundUser);
  }

  return null;
};

/**
 * Mengirim pengajuan janji temu dari pengunjung eksternal.
 * Nantinya akan digantikan oleh: POST /api/janji-temu
 */
export const kirimJanjiTemu = async (data) => {
  await delay(300);
  const payload = {
    ...data,
    sumber: data.sumber || 'qr',
  };
  const saved = saveAppointment(payload);
  if (!saved) {
    throw new Error('Gagal mengirim pengajuan janji temu. Pastikan semua kolom wajib telah diisi.');
  }
  return saved;
};
