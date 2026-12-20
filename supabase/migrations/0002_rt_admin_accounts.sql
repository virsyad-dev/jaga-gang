-- =====================================================================
-- JagaGang — Migrasi 0002: Penguatan Akun Khusus Ketua RT & Indeks
-- Jalankan setelah 0001_jagagang_init.sql di Supabase SQL Editor.
-- =====================================================================

-- Indeks untuk mempercepat daftar akun & verifikasi di Panel Ketua RT
create index if not exists residents_peran_verif_idx on public.residents (peran, terverifikasi, created_at desc);

-- Pastikan service_role (SUPABASE_SERVICE_ROLE_KEY / Secret Key) punya hak penuh pada tabel aplikasi
grant select, insert, update, delete on table
  public.residents,
  public.patrol_schedules,
  public.vacant_houses,
  public.environment_logs
to service_role;

-- Pastikan Ketua RT tetap tidak bisa menghapus dirinya sendiri lewat API biasa
-- dan akun baru dari Supabase Auth tetap berstatus default 'warga'.
-- Pembuatan akun resmi dilakukan melalui Server Action (SUPABASE_SERVICE_ROLE_KEY)
-- yang memverifikasi peran = 'ketua_rt' sebelum memanggil auth.admin.createUser().

-- PENGATURAN WAJIB DI DASHBOARD SUPABASE:
--   Authentication -> Sign In / Providers -> User Signups
--   MATIKAN "Allow new users to sign up" (Enable Signups = OFF)
--   agar tidak ada warga yang bisa mendaftar sendiri lewat API publik anon key.
--   (Service Role Key dari Panel Ketua RT tetap bisa membuat akun!)

-- Catatan pembuatan akun Ketua RT pertama (bila signup publik sudah dimatikan):
--   1. Buka Supabase Dashboard -> Authentication -> Users -> "Add user" -> "Create new user"
--      (isi email & password, centang "Auto Confirm User").
--   2. Jalankan SQL berikut di SQL Editor:
--      update public.residents
--      set peran = 'ketua_rt', terverifikasi = true, nama = 'Pak RT', blok_rumah = 'A-01'
--      where id = (select id from auth.users where email = 'ketua@contoh.id');
