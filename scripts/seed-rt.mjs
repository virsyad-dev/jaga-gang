/**
 * Skrip seeding awal JagaGang:
 *  1) Mengisi jadwal ronda Senin–Minggu di public.patrol_schedules
 *  2) Membuat / menaikkan akun pertama menjadi Ketua RT (peran = 'ketua_rt', terverifikasi = true)
 *
 * Cara pakai:
 *   Pastikan .env.local sudah berisi:
 *     NEXT_PUBLIC_SUPABASE_URL
 *     SUPABASE_SERVICE_ROLE_KEY
 *   Lalu jalankan:
 *     node scripts/seed-rt.mjs <email> <password> "<nama>" "<blok>" "<no_wa>"
 *
 * Contoh:
 *   node scripts/seed-rt.mjs ketuart@jagagang.id SandiKuat123 "Pak Budi" "A-01" "6281200000001"
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error("File .env.local tidak ditemukan.");
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

const JADWAL_AWAL = [
  { hari: "Senin", petugas_nama: "Pak Slamet", petugas_wa: "6281200010001" },
  { hari: "Selasa", petugas_nama: "Andi Pratama", petugas_wa: "6281200010002" },
  { hari: "Rabu", petugas_nama: "Pak Slamet", petugas_wa: "6281200010001" },
  { hari: "Kamis", petugas_nama: "Bagas Wijaya", petugas_wa: "6281200010003" },
  { hari: "Jumat", petugas_nama: "Hendra K.", petugas_wa: "6281200010004" },
  { hari: "Sabtu", petugas_nama: "Andi Pratama", petugas_wa: "6281200010002" },
  { hari: "Minggu", petugas_nama: "Bagas Wijaya", petugas_wa: "6281200010003" },
];

async function main() {
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || url.includes("xxxxxxxx")) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL belum diisi dengan benar di .env.local.");
  }
  if (!serviceKey || serviceKey === "eyJ..." || serviceKey.length < 20) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY masih kosong/placeholder di .env.local. Ambil dari Supabase Dashboard -> Project Settings -> API Keys (service_role / secret key)."
    );
  }

  const email = (process.argv[2] ?? process.env.SEED_RT_EMAIL ?? "").trim().toLowerCase();
  const password = process.argv[3] ?? process.env.SEED_RT_PASSWORD ?? "";
  const nama = (process.argv[4] ?? process.env.SEED_RT_NAMA ?? "Ketua RT").trim();
  const blok = (process.argv[5] ?? process.env.SEED_RT_BLOK ?? "A-01").trim();
  const wa = (process.argv[6] ?? process.env.SEED_RT_WA ?? process.env.NEXT_PUBLIC_WA_KEAMANAN_RT ?? "").replace(/\D/g, "");

  if (!email || !password) {
    throw new Error(
      'Sertakan email dan kata sandi Ketua RT:\n  node scripts/seed-rt.mjs <email> <password> "<nama>" "<blok>" "<no_wa>"'
    );
  }
  if (password.length < 8) {
    throw new Error("Kata sandi Ketua RT minimal 8 karakter.");
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Seed jadwal ronda
  console.log("1/2 Mengisi jadwal ronda Senin–Minggu...");
  const { error: jErr } = await admin
    .from("patrol_schedules")
    .upsert(JADWAL_AWAL, { onConflict: "hari" });
  if (jErr) {
    throw new Error(
      `Gagal seed patrol_schedules: ${jErr.message}\nPastikan supabase/migrations/0001_jagagang_init.sql sudah dijalankan di Supabase SQL Editor.`
    );
  }
  console.log("    OK — 7 jadwal ronda siap.");

  // 2. Buat atau perbarui akun Ketua RT
  console.log(`2/2 Membuat akun Ketua RT (${email})...`);
  let userId = null;

  const { data: created, error: cErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nama, blok_rumah: blok, no_wa: wa || null },
  });

  if (cErr) {
    if (cErr.message.toLowerCase().includes("already")) {
      const { data: list, error: lErr } = await admin.auth.admin.listUsers({ perPage: 200 });
      if (lErr) throw new Error("Akun sudah ada tetapi gagal mencarinya: " + lErr.message);
      const found = list.users.find((u) => (u.email ?? "").toLowerCase() === email);
      if (!found) throw new Error("Email sudah terdaftar tetapi user tidak ditemukan.");
      userId = found.id;
      const { error: uErr } = await admin.auth.admin.updateUserById(userId, {
        password,
        email_confirm: true,
      });
      if (uErr) throw new Error("Gagal memperbarui password akun existing: " + uErr.message);
      console.log("    Akun sudah ada — password diperbarui & akan dinaikkan ke ketua_rt.");
    } else {
      throw new Error("Gagal membuat user Auth: " + cErr.message);
    }
  } else {
    userId = created.user.id;
    console.log("    User Auth berhasil dibuat.");
  }

  const { error: rErr } = await admin.from("residents").upsert(
    {
      id: userId,
      nama,
      blok_rumah: blok,
      no_wa: wa || null,
      peran: "ketua_rt",
      terverifikasi: true,
    },
    { onConflict: "id" }
  );
  if (rErr) {
    throw new Error("Gagal menyimpan profil Ketua RT di tabel residents: " + rErr.message);
  }

  console.log("    OK — Akun Ketua RT aktif & terverifikasi!");
  console.log("\nRingkasan Login Ketua RT:");
  console.log(`  Email : ${email}`);
  console.log(`  Nama  : ${nama}`);
  console.log(`  Blok  : ${blok}`);
  console.log(`  Peran : ketua_rt (terverifikasi)`);
}

main().catch((err) => {
  console.error("\n[GAGAL]", err.message);
  process.exit(1);
});
