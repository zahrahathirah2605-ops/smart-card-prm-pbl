import { saveAppointment } from '../utils/cardStorage';
import { getAdminUsers, updateAdminUser } from '../utils/adminStorage';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

const slugify = (text = '') =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Pemetaan satu tempat dari kolom database (snake_case) / data tiruan ke properti React
const mapRowToCard = (row) => {
  const nama = row.nama_lengkap || row.namaLengkap || row.nama || '';
  const unit = row.instansi || row.unit || 'Politeknik Negeri Batam';
  const jabatan = row.jabatan || 'Civitas Akademika';
  const slug = row.slug || row.cardId || slugify(nama) || String(row.id_kartu || row.id || '');
  const foto = row.foto || row.photoUrl || row.cardProfile?.photoUrl || '';
  const tampilPublik =
    row.tampil_publik !== undefined
      ? Boolean(row.tampil_publik)
      : row.tampilPublik !== false;

  return {
    id: row.id_kartu || row.id,
    slug,
    nama,
    namaLengkap: nama,
    jabatan,
    unit,
    instansi: unit,
    email: row.email || '',
    telepon: row.nomor_telepon || row.telepon || '',
    foto,
    photoUrl: foto,
    tampilPublik,
    instagram: row.instagram || '',
    twitterX: row.twitter_x || row.twitterX || '',
    facebook: row.facebook || '',
    linkedin: row.linkedin || '',
    portofolio: row.portofolio || '',
    bio: row.bio || row.cardProfile?.bio || `${nama} bertugas sebagai ${jabatan} di ${unit}.`,
  };
};

export const daftarPengguna = () => getAdminUsers();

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
 * Mencari kartu pegawai/dosen yang tampil secara publik (tampil_publik = 1).
 * Endpoint: GET /api/publik/kartu?cari=...
 */
export const cariKartu = async (kata = '') => {
  const query = (kata || '').trim();

  if (USE_MOCK) {
    await delay(250);
    const qLower = query.toLowerCase();
    const publicCards = daftarPengguna()
      .filter((u) => u.tampilPublik !== false && u.status !== 'Nonaktif' && u.role !== 'Admin' && u.role !== 'admin')
      .map(mapRowToCard);

    if (!qLower) return publicCards;
    return publicCards.filter(
      (item) =>
        item.nama.toLowerCase().includes(qLower) ||
        item.unit.toLowerCase().includes(qLower) ||
        item.jabatan.toLowerCase().includes(qLower)
    );
  }

  const res = await fetch(`${API_URL}/publik/kartu?cari=${encodeURIComponent(query)}`);
  if (!res.ok) {
    throw new Error('Failed to load data, please try again.');
  }
  const rows = await res.json();
  return Array.isArray(rows) ? rows.map(mapRowToCard) : [];
};

/**
 * Mengambil detail kartu berdasarkan slug.
 * Endpoint: GET /api/publik/kartu/:slug
 */
export const ambilKartuBySlug = async (slug) => {
  if (!slug) return null;

  if (USE_MOCK) {
    await delay(200);
    const normalizedSlug = slug.trim().toLowerCase();
    const foundUser = daftarPengguna().find((u) => {
      const userSlug = (u.cardId || slugify(u.namaLengkap) || '').toLowerCase();
      return userSlug === normalizedSlug || (u.id && u.id.toLowerCase() === normalizedSlug);
    });
    return foundUser ? mapRowToCard(foundUser) : null;
  }

  const res = await fetch(`${API_URL}/publik/kartu/${encodeURIComponent(slug)}`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error('Failed to load data, please try again.');
  }
  const row = await res.json();
  return mapRowToCard(row);
};

export const ambilKartuSayaApi = async () => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/kartu-saya`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const err = new Error('Failed to load your business card.');
    err.status = res.status;
    throw err;
  }
  return res.json();
};

export const simpanKartuSayaApi = async (cardData) => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/kartu-saya`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(cardData),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.error || 'Failed to save business card.');
    err.status = res.status;
    throw err;
  }
  return res.json();
};

/**
 * Mengirim pengajuan janji temu dari pengunjung eksternal ke database MySQL.
 * Endpoint: POST /api/janji-temu
 */
export const kirimJanjiTemu = async (data) => {
  if (USE_MOCK) {
    await delay(300);
    const saved = saveAppointment({ ...data, sumber: data.sumber || 'qr' });
    if (!saved) {
      throw new Error('Failed to submit appointment request. Please ensure all required fields are filled in.');
    }
    return saved;
  }

  const res = await fetch(`${API_URL}/janji-temu`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...data,
      sumber: data.sumber || 'qr',
    }),
  });

  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(result.error || 'Failed to submit appointment request.');
  }
  return result;
};

export const ambilJanjiTemuSayaApi = async () => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/janji-temu`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const err = new Error('Failed to load appointment list.');
    err.status = res.status;
    throw err;
  }
  const rows = await res.json();
  return Array.isArray(rows) ? rows : [];
};

export const perbaruiStatusJanjiTemuApi = async (id, status, alasanRespon = '') => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/janji-temu/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ status, alasanRespon }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to update appointment status.');
  }
  return res.json();
};

export const ambilKontakRelasiApi = async () => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/kontak`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    const err = new Error('Failed to load relationship contacts.');
    err.status = res.status;
    throw err;
  }
  const rows = await res.json();
  return Array.isArray(rows) ? rows : [];
};

export const simpanKontakRelasiApi = async (payload) => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/kontak`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to save relationship contact.');
  }
  return data;
};

export const hapusKontakRelasiApi = async (id) => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/kontak/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete relationship contact.');
  }
  return data;
};

export const ubahPasswordApi = async (oldPassword, newPassword) => {
  const token = localStorage.getItem('smart_card_token');
  const res = await fetch(`${API_URL}/ubah-password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ oldPassword, newPassword }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update password.');
  }
  return data;
};