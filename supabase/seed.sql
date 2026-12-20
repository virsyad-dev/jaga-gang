-- =====================================================================
-- JagaGang — Seed Data Awal
-- Jalankan di Supabase SQL Editor SETELAH:
--   1. supabase/migrations/0001_jagagang_init.sql
--   2. supabase/migrations/0002_rt_admin_accounts.sql
-- =====================================================================

-- 1) Jadwal ronda Senin–Minggu (silakan ganti nama & nomor WA sesuai RT Anda)
insert into public.patrol_schedules (hari, petugas_nama, petugas_wa) values
  ('Senin',  'Pak Slamet',   '6281200010001'),
  ('Selasa', 'Andi Pratama', '6281200010002'),
  ('Rabu',   'Pak Slamet',   '6281200010001'),
  ('Kamis',  'Bagas Wijaya', '6281200010003'),
  ('Jumat',  'Hendra K.',    '6281200010004'),
  ('Sabtu',  'Andi Pratama', '6281200010002'),
  ('Minggu', 'Bagas Wijaya', '6281200010003')
on conflict (hari) do nothing;

-- 2) Akun Pertama: Ketua RT (idempoten — aman dijalankan berulang kali)
--    Silakan ubah email, kata sandi, nama, blok, dan nomor WA di bawah sebelum klik Run!
do $$
declare
  v_email    text := 'ketuart@jagagang.id';
  v_password text := 'JagaGangRT04!';     -- GANTI setelah login pertama
  v_nama     text := 'Pak RT';
  v_blok     text := 'A-01';
  v_wa       text := '6281200000001';
  v_uid      uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(v_email);

  if v_uid is null then
    v_uid := gen_random_uuid();

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      created_at,
      updated_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_uid,
      'authenticated',
      'authenticated',
      lower(v_email),
      extensions.crypt(v_password, extensions.gen_salt('bf')),
      now(),
      '',
      '',
      '',
      '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('nama', v_nama, 'blok_rumah', v_blok, 'no_wa', v_wa),
      false,
      now(),
      now()
    );

    insert into auth.identities (
      id,
      user_id,
      provider_id,
      provider,
      identity_data,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_uid,
      v_uid::text,
      'email',
      jsonb_build_object(
        'sub', v_uid::text,
        'email', lower(v_email),
        'email_verified', true,
        'phone_verified', false
      ),
      now(),
      now(),
      now()
    );
  end if;

  -- Pastikan profil residents berperan 'ketua_rt' & terverifikasi
  insert into public.residents (id, nama, blok_rumah, no_wa, peran, terverifikasi)
  values (v_uid, v_nama, v_blok, v_wa, 'ketua_rt', true)
  on conflict (id) do update set
    nama          = excluded.nama,
    blok_rumah    = excluded.blok_rumah,
    no_wa         = excluded.no_wa,
    peran         = 'ketua_rt',
    terverifikasi = true;
end $$;
