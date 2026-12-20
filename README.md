# JagaGang — Ronda & Keamanan Lingkungan (Tema Nusantara)

Next.js 15 (App Router) + Tailwind CSS + Supabase (Auth, PostgreSQL, Row Level Security, Realtime) + PWA.
Tiga peran: **Warga**, **Petugas Ronda**, dan **Ketua RT**. **Hanya Ketua RT yang dapat membuat akun baru.**

## Yang sudah diperbarui
- **Tema Nusantara Malam** sesuai folder desain (`Plus Jakarta Sans` + `Cormorant Garamond`, latar indigo bermotif kawung, hero pendopo/lentera emas, border tumpal di navigasi bawah, kartu utilitas 3-status: `Normal` / `Dilaporkan` / `Gangguan`).
- **Login Khusus Pengurus RT**: pendaftaran mandiri (`Daftar`) dihapus dari `/login`. Halaman login dilengkapi toggle *Lihat/Tutup* kata sandi, persetujuan privasi data warga, dan catatan bahwa akun dibuat oleh pengurus RT.
- **Dashboard Ketua RT (`/ketua-rt`)**:
  - Ringkasan statistik lingkungan (total akun, menunggu verifikasi, laporan utilitas/gangguan, rumah kosong aktif).
  - Verifikasi laporan utilitas (**Dilaporkan → Konfirmasi Gangguan → Tandai Normal**).
  - **Kelola Akun (khusus Pak RT)**: buat akun baru (`Warga` atau `Petugas Ronda`) dengan pembuat kata sandi acak dan tautan kirim login otomatis via **WhatsApp (`wa.me`)**, edit data warga, ubah peran, reset kata sandi, verifikasi, dan hapus akun.
  - Kelola jadwal ronda mingguan (Senin–Minggu).
- **Dashboard Petugas Ronda** di `/` untuk peran `petugas`: toggle status pos (`Aman` / `Sedang Keliling`), peringatan SOS mendesak, daftar permintaan kawal, dan daftar rumah kosong prioritas patroli.
- **Alur MVP SOS & Kawal Malam**:
  - Tombol SOS tahan 2 detik dengan hitung mundur langsung, sheet *SOS Terkirim*, dan sheet *SOS Gagal / Offline* (fallback telepon 112 / pos). Bila `NEXT_PUBLIC_WA_KEAMANAN_RT` kosong, otomatis mengarah ke nomor WA petugas shift malam ini.
  - *Minta Kawal dari Gerbang* (5 / 10 / 15 menit) menyusun pesan WhatsApp otomatis ke petugas dan menampilkan progres vertikal (*Menunggu Petugas → Petugas Menuju Gerbang → Selesai*).

## Menjalankan di komputer

1. **Buat proyek Supabase** (supabase.com), pilih wilayah *Southeast Asia (Singapore)*.
2. Di **SQL Editor**, jalankan berurutan:
   - `supabase/migrations/0001_jagagang_init.sql`
   - `supabase/migrations/0002_rt_admin_accounts.sql`
   - `supabase/seed.sql`
3. **Matikan pendaftaran mandiri (WAJIB agar hanya Pak RT yang bisa buat akun)**:
   - Buka **Authentication → Sign In / Providers → User Signups**
   - Matikan **Allow new users to sign up**.
4. **Buat akun Ketua RT pertama**:
   - Buka **Authentication → Users → Add user → Create new user** (isi email & kata sandi, centang *Auto Confirm User*).
   - Jalankan di **SQL Editor**:
     ```sql
     update public.residents
     set peran = 'ketua_rt', terverifikasi = true, nama = 'Pak RT', blok_rumah = 'A-01'
     where id = (select id from auth.users where email = 'email.ketua@contoh.id');
     ```
5. Salin `.env.example` menjadi `.env.local` dan isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(khusus server — JANGAN pakai prefix `NEXT_PUBLIC_`, dipakai oleh `/ketua-rt` untuk membuat akun, reset sandi, dan hapus akun)*
   - `NEXT_PUBLIC_WA_KEAMANAN_RT` (nomor WA pos/keamanan, format `628…`)
   - `NEXT_PUBLIC_RT_LABEL` (mis. `RT 04 / RW 02`)
   - `NEXT_PUBLIC_SITE_URL` (mis. `http://localhost:3000`)
6. Jalankan aplikasi:
   ```bash
   npm install
   npm run dev      # http://localhost:3000
   ```
7. Masuk sebagai **Ketua RT**, buka **Panel RT** (`/ketua-rt`), lalu buat akun Warga dan Petugas Ronda dari tab **Akun**.

## Aturan privasi database (RLS)

| Data | Siapa yang bisa membaca |
|---|---|
| `vacant_houses` (rumah kosong) | pemilik rumah, petugas, Ketua RT |
| `environment_logs` kategori `tamu`, `kawal_malam` | pelapor, petugas, Ketua RT |
| SOS, mencurigakan, utilitas, pos | semua warga terverifikasi |
| Buat / hapus akun & reset sandi | hanya Ketua RT (Server Action + `SUPABASE_SERVICE_ROLE_KEY`) |
| Ubah jadwal ronda & peran | hanya Ketua RT |
| Kembalikan utilitas ke Normal | hanya Ketua RT |

## Struktur proyek

```
app/(app)/              halaman utama (Beranda, Lapor, Titip Rumah, Jadwal & Log, Panel Ketua RT)
app/login/              halaman masuk khusus akun buatan RT
app/actions.ts          server actions: SOS, kawal, laporan, titip rumah, jadwal, kelola akun RT
components/             Hero, BottomNav, UtilGrid, SosCard, KawalCard, PanelKetuaRT, …
lib/supabase/           klien browser, server, dan admin (service role server-only)
supabase/migrations/    skema 4 tabel + RLS + trigger + catatan keamanan signup RT
public/                 manifest.webmanifest, sw.js (v2), offline.html, ikon
```

## Batasan yang perlu diketahui
- Pesan WhatsApp memakai tautan `wa.me` (pengguna menekan tombol kirim sendiri); belum ada pengiriman otomatis via WA Gateway.
- Notifikasi dorong (push) belum tersedia; pembaruan langsung berjalan via Supabase Realtime saat aplikasi terbuka.
- Pastikan `SUPABASE_SERVICE_ROLE_KEY` hanya disimpan di `.env.local` lokal atau Environment Variables di dashboard Vercel, tidak pernah di-commit ke Git.
