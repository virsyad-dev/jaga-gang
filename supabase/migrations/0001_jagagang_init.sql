-- =====================================================================
-- JagaGang — skema database, Row Level Security, dan trigger
-- Jalankan di Supabase: SQL Editor (atau `supabase db push`).
-- =====================================================================

-- ---------- Tipe enum ----------
create type public.peran         as enum ('warga', 'petugas', 'ketua_rt');
-- 'pos_update' = tambahan kecil di luar PRD, dipakai untuk "konfirmasi keamanan pos" di live feed (FR-05)
create type public.log_kategori  as enum ('sos','kawal_malam','tamu','mencurigakan','utilitas_listrik','utilitas_air','utilitas_jalan','pos_update');
create type public.log_status    as enum ('aktif', 'ditangani', 'selesai');
create type public.rumah_status  as enum ('aktif', 'selesai');

-- ---------- Tabel ----------
-- 1) residents: satu baris per akun (id = auth.users.id)
create table public.residents (
  id            uuid primary key references auth.users(id) on delete cascade,
  nama          text not null check (char_length(nama) between 1 and 60),
  blok_rumah    text not null check (char_length(blok_rumah) between 1 and 20),
  no_wa         text check (no_wa is null or no_wa ~ '^[0-9]{8,16}$'),
  peran         public.peran not null default 'warga',
  terverifikasi boolean not null default false,   -- diverifikasi Ketua RT
  created_at    timestamptz not null default now()
);

-- 2) patrol_schedules: 7 baris (Senin..Minggu)
create table public.patrol_schedules (
  id           uuid primary key default gen_random_uuid(),
  hari         text not null unique check (hari in ('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu')),
  petugas_nama text not null,
  petugas_wa   text not null check (petugas_wa ~ '^[0-9]{8,16}$'),
  status_pos   text not null default 'Aman' check (status_pos in ('Aman','Sedang Keliling')),
  updated_at   timestamptz not null default now()
);

-- 3) vacant_houses: titip pantau rumah kosong (PRIVAT)
create table public.vacant_houses (
  id             uuid primary key default gen_random_uuid(),
  resident_id    uuid not null references public.residents(id) on delete cascade,
  blok_rumah     text not null check (char_length(blok_rumah) between 1 and 20),
  tanggal_pergi  date not null,
  tanggal_pulang date not null,
  kontak_darurat text not null check (char_length(kontak_darurat) between 8 and 20),
  catatan        text check (catatan is null or char_length(catatan) <= 250),
  status         public.rumah_status not null default 'aktif',
  terakhir_dicek timestamptz,
  dicek_nama     text,
  created_at     timestamptz not null default now(),
  constraint pulang_setelah_pergi check (tanggal_pulang >= tanggal_pergi)
);
create index vacant_houses_status_idx on public.vacant_houses (status, tanggal_pulang);

-- 4) environment_logs: SOS, kawal malam, laporan, utilitas
create table public.environment_logs (
  id           uuid primary key default gen_random_uuid(),
  pelapor_id   uuid not null references public.residents(id) on delete cascade,
  pelapor_nama text not null default '',          -- diisi trigger (salinan nama saat lapor)
  pelapor_blok text not null default '',
  kategori     public.log_kategori not null,
  lokasi_blok  text not null check (char_length(lokasi_blok) between 1 and 30),
  keterangan   text not null default '' check (char_length(keterangan) <= 300),
  status       public.log_status not null default 'aktif',
  menit_tiba   smallint check (menit_tiba in (5,10,15)),    -- khusus kawal_malam
  durasi_hari  smallint check (durasi_hari between 1 and 7), -- khusus tamu
  privat       boolean not null default false,               -- diisi trigger
  dibatalkan   boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index environment_logs_feed_idx on public.environment_logs (created_at desc);
create index environment_logs_open_idx on public.environment_logs (kategori, status);

-- ---------- Fungsi bantu (SECURITY DEFINER agar tidak rekursif terhadap RLS) ----------
create or replace function public.peran_saya() returns public.peran
language sql stable security definer set search_path = public as
$$ select peran from public.residents where id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select peran in ('petugas','ketua_rt') from public.residents where id = auth.uid()), false) $$;

create or replace function public.is_ketua() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select peran = 'ketua_rt' from public.residents where id = auth.uid()), false) $$;

create or replace function public.is_verified() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select terverifikasi or peran <> 'warga' from public.residents where id = auth.uid()), false) $$;

revoke all on function public.peran_saya(), public.is_staff(), public.is_ketua(), public.is_verified() from public, anon;
grant execute on function public.peran_saya(), public.is_staff(), public.is_ketua(), public.is_verified() to authenticated;

-- ---------- Trigger: akun baru -> baris residents (peran SELALU 'warga') ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.residents (id, nama, blok_rumah, no_wa)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'nama'), ''), split_part(new.email, '@', 1)), 60),
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'blok_rumah'), ''), '-'), 20),
    nullif(regexp_replace(coalesce(new.raw_user_meta_data->>'no_wa', ''), '\D', '', 'g'), '')
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Trigger penjaga kolom ----------
-- Catatan: auth.uid() bernilai NULL saat lewat SQL Editor / service_role, sehingga admin tetap bisa mengubah apa pun.

-- residents: hanya Ketua RT yang boleh mengubah peran / status verifikasi
create or replace function public.guard_residents() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_ketua() then
    new.peran := old.peran;
    new.terverifikasi := old.terverifikasi;
  end if;
  return new;
end $$;
create trigger guard_residents before update on public.residents
  for each row execute function public.guard_residents();

-- patrol_schedules: petugas hanya boleh mengubah status_pos; Ketua RT boleh semuanya
create or replace function public.guard_schedules() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_ketua() then
    new.hari := old.hari; new.petugas_nama := old.petugas_nama; new.petugas_wa := old.petugas_wa;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger guard_schedules before update on public.patrol_schedules
  for each row execute function public.guard_schedules();

-- vacant_houses: selain pemilik, staf hanya boleh mengisi penanda "sudah dicek"
create or replace function public.guard_vacant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and old.resident_id <> auth.uid() then
    new.resident_id := old.resident_id; new.blok_rumah := old.blok_rumah;
    new.tanggal_pergi := old.tanggal_pergi; new.tanggal_pulang := old.tanggal_pulang;
    new.kontak_darurat := old.kontak_darurat; new.catatan := old.catatan; new.status := old.status;
  end if;
  return new;
end $$;
create trigger guard_vacant before update on public.vacant_houses
  for each row execute function public.guard_vacant();

-- environment_logs: isi otomatis saat insert + batasi perubahan saat update
create or replace function public.logs_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.residents;
begin
  select * into r from public.residents where id = new.pelapor_id;
  new.pelapor_nama := r.nama;
  new.pelapor_blok := r.blok_rumah;
  new.privat := new.kategori in ('tamu', 'kawal_malam');   -- tamu & kawal tidak tampil ke warga lain
  new.status := 'aktif';
  if new.kategori = 'pos_update' then new.status := 'selesai'; end if;
  return new;
end $$;
create trigger logs_before_insert before insert on public.environment_logs
  for each row execute function public.logs_before_insert();

create or replace function public.logs_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is null then return new; end if;

  -- kolom identitas tidak boleh berubah
  new.pelapor_id := old.pelapor_id; new.pelapor_nama := old.pelapor_nama; new.pelapor_blok := old.pelapor_blok;
  new.kategori := old.kategori; new.privat := old.privat; new.created_at := old.created_at;

  if not public.is_staff() then
    -- pelapor biasa: hanya boleh menutup SOS / kawal miliknya sendiri
    if old.kategori not in ('sos', 'kawal_malam') or new.status <> 'selesai' then
      raise exception 'Tidak diizinkan mengubah laporan ini';
    end if;
    new.lokasi_blok := old.lokasi_blok; new.menit_tiba := old.menit_tiba; new.durasi_hari := old.durasi_hari;
  elsif old.kategori::text like 'utilitas\_%' and new.status = 'selesai' and not public.is_ketua() then
    -- status utilitas hanya boleh dikembalikan ke Normal oleh Ketua RT
    raise exception 'Hanya Ketua RT yang dapat mengembalikan utilitas ke Normal';
  end if;
  return new;
end $$;
create trigger logs_before_update before update on public.environment_logs
  for each row execute function public.logs_before_update();

-- ---------- Row Level Security ----------
alter table public.residents        enable row level security;
alter table public.patrol_schedules enable row level security;
alter table public.vacant_houses    enable row level security;
alter table public.environment_logs enable row level security;

-- residents
create policy residents_select on public.residents for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy residents_update_own on public.residents for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy residents_update_ketua on public.residents for update to authenticated
  using (public.is_ketua()) with check (public.is_ketua());

-- patrol_schedules
create policy schedules_select on public.patrol_schedules for select to authenticated
  using (public.is_verified());
create policy schedules_update on public.patrol_schedules for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- vacant_houses  ← ATURAN PRIVASI WAJIB (FR-04): hanya pemilik, petugas, dan Ketua RT
create policy vacant_select on public.vacant_houses for select to authenticated
  using (resident_id = auth.uid() or public.is_staff());
create policy vacant_insert on public.vacant_houses for insert to authenticated
  with check (resident_id = auth.uid() and public.is_verified());
create policy vacant_update on public.vacant_houses for update to authenticated
  using (resident_id = auth.uid() or public.is_staff())
  with check (resident_id = auth.uid() or public.is_staff());
-- tidak ada policy DELETE: riwayat disimpan (status 'selesai')

-- environment_logs
create policy logs_select on public.environment_logs for select to authenticated
  using (public.is_staff() or pelapor_id = auth.uid() or (not privat and public.is_verified()));
create policy logs_insert on public.environment_logs for insert to authenticated
  with check (
    pelapor_id = auth.uid()
    and (kategori = 'sos' or public.is_verified())          -- SOS boleh dari akun belum terverifikasi
    and (kategori <> 'pos_update' or public.is_staff())
  );
create policy logs_update on public.environment_logs for update to authenticated
  using (public.is_staff() or pelapor_id = auth.uid())
  with check (public.is_staff() or pelapor_id = auth.uid());

-- ---------- View status utilitas (mengikuti RLS pemanggil) ----------
create or replace view public.utility_status with (security_invoker = true) as
select u.kat as kategori,
       l.id as log_id, l.keterangan, l.lokasi_blok, l.status, l.created_at,
       (l.id is null) as normal
from (values ('utilitas_listrik'::public.log_kategori), ('utilitas_air'), ('utilitas_jalan')) as u(kat)
left join lateral (
  select e.* from public.environment_logs e
  where e.kategori = u.kat and e.status <> 'selesai'
  order by e.created_at desc limit 1
) l on true;
grant select on public.utility_status to authenticated;

-- ---------- Hak akses tabel (RLS tetap berlaku) ----------
revoke all on public.residents, public.patrol_schedules, public.vacant_houses, public.environment_logs from anon;
grant select, update on public.residents to authenticated;
grant select, update on public.patrol_schedules to authenticated;
grant select, insert, update on public.vacant_houses to authenticated;
grant select, insert, update on public.environment_logs to authenticated;

-- ---------- Realtime (dibatasi RLS). vacant_houses sengaja TIDAK dipublikasikan ----------
alter publication supabase_realtime add table public.environment_logs, public.patrol_schedules;
