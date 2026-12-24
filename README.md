# smart-card-prm-pbl

Aplikasi Smart Business Card & Professional Relationship Management (PRM) merupakan aplikasi berbasis web responsif (mobile-friendly) yang memungkinkan pengguna membuat, membagikan, menyimpan, dan mengelola kartu nama digital serta relasi profesional.

## Teknologi
React.js (Vite), Node.js + Express, MySQL

## Cara Instalasi
1. Clone repositori dan pasang dependensi frontend:
   ```bash
   git clone https://github.com/zahrahathirah2605-ops/smart-card-prm-pbl.git
   cd smart-card-prm-pbl
   npm install
   ```
2. Salin `.env.frontend.example` menjadi `.env` di folder utama.
3. Buat database MySQL bernama `smart_business_card_prm`, salin `server/.env.example` menjadi `server/.env`, lalu jalankan backend:
   ```bash
   cd server
   npm install
   npm start
   ```
4. Di terminal lain, dari folder utama, jalankan frontend:
   ```bash
   npm run dev
   ```
5. Buka `http://localhost:5173`.

## Variabel Lingkungan

### Frontend
```env
VITE_API_URL=http://localhost:5000/api
VITE_USE_MOCK=false
```

### Backend (`server/.env`)
```env
DB_HOST=localhost
DB_USER=root
DB_NAME=smart_business_card_prm
PORT=5000
```

## Akun Uji
| Peran | Email | Kata sandi |
| --- | --- | --- |
| Admin | [-] | [-] |
| Pengguna internal | [-] | [-] |

## Kebutuhan Fungsional Tambahan (PRM Notifications)

### FR-PRM-04: Notifikasi Email Otomatis & Alasan Status Janji Temu
Sistem mengirimkan notifikasi email otomatis ke pihak eksternal saat status janji temu dikonfirmasi (**Disetujui / Ditolak**).

1. **Pengajuan:** Pihak eksternal mengajukan janji temu melalui tautan/scan kartu nama digital dengan mencantumkan email aktif dan agenda.
2. **Peninjauan:** Pengajuan masuk ke halaman **Kelola PRM** milik host.
3. **Keputusan:** Host menekan **Setujui** atau **Tolak**, lalu mengisi alasan/catatan (misalnya link Google Meet, ruang rapat, atau bentrok jadwal).
4. **Email otomatis:** Sistem memperbarui status dan mengirim keputusan beserta alasannya ke email pihak eksternal.
5. **Riwayat:** Keputusan dan status pengiriman email tercatat di **Riwayat PRM**.
