"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, getAdminConfigStatus } from "@/lib/supabase/admin";
import { digits, hariMalamIni, waLink, fmtJam } from "@/lib/format";
import type { Hasil, Kategori, Peran, Status } from "@/lib/types";

const ok = (pesan: string, extra: Partial<Hasil> = {}): Hasil => ({ ok: true, pesan, ...extra });
const gagal = (pesan: string): Hasil => ({ ok: false, pesan });
const bump = () => revalidatePath("/", "layout");

async function ctx() {
  const sb = await createClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  const { data: me } = await sb.from("residents").select("*").eq("id", user.id).maybeSingle();
  return me ? { sb, user, me } : null;
}

const NOAUTH = gagal("Sesi berakhir. Silakan masuk lagi.");
const pesanDb = (m: string, cadangan: string) => (m.includes("Ketua RT") ? m : cadangan);

/* ---------- SOS ---------- */
export async function kirimSOS(): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  const { sb, user, me } = c;
  const { data, error } = await sb
    .from("environment_logs")
    .insert({
      pelapor_id: user.id,
      kategori: "sos",
      lokasi_blok: me.blok_rumah,
      keterangan: "Tombol SOS ditekan.",
    })
    .select("created_at")
    .single();
  if (error || !data) return gagal("SOS gagal dicatat. Hubungi 112 langsung.");

  let targetWa = digits(process.env.NEXT_PUBLIC_WA_KEAMANAN_RT ?? "");
  if (!targetWa) {
    const { data: j } = await sb
      .from("patrol_schedules")
      .select("petugas_wa")
      .eq("hari", hariMalamIni())
      .maybeSingle();
    targetWa = digits(j?.petugas_wa);
  }

  bump();
  const teks = `🚨 SOS JagaGang! ${me.nama} (Blok ${me.blok_rumah}) meminta bantuan pukul ${fmtJam(data.created_at)} WIB. Mohon segera ke lokasi.`;
  return ok("SOS terkirim ke petugas dan warga", {
    waUrl: targetWa ? waLink(targetWa, teks) : undefined,
  });
}

/* ---------- Kawal malam ---------- */
export async function mintaKawal(menit: number, blok: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  blok = blok.trim().slice(0, 20);
  if (![5, 10, 15].includes(menit)) return gagal("Pilih estimasi 5, 10, atau 15 menit.");
  if (!blok) return gagal("Isi blok tujuan.");

  const { data: aktif } = await c.sb
    .from("environment_logs")
    .select("id")
    .eq("kategori", "kawal_malam")
    .eq("pelapor_id", c.user.id)
    .neq("status", "selesai")
    .limit(1);
  if (aktif?.length) return gagal("Kamu masih punya permintaan kawal yang aktif.");

  const { data: log, error } = await c.sb
    .from("environment_logs")
    .insert({
      pelapor_id: c.user.id,
      kategori: "kawal_malam",
      lokasi_blok: blok,
      menit_tiba: menit,
      keterangan: `Minta dikawal dari gerbang ke ${blok}, tiba ±${menit} menit.`,
    })
    .select("created_at")
    .single();
  if (error || !log) return gagal("Permintaan gagal dikirim. Coba lagi.");

  const { data: j } = await c.sb
    .from("patrol_schedules")
    .select("petugas_nama, petugas_wa")
    .eq("hari", hariMalamIni())
    .maybeSingle();
  const waTarget = digits(j?.petugas_wa ?? process.env.NEXT_PUBLIC_WA_KEAMANAN_RT ?? "");
  const pesanWa = `Halo ${j?.petugas_nama ?? "Petugas"}, saya ${c.me.nama} meminta kawal dari gerbang ke Blok ${blok} pukul ${fmtJam(log.created_at)} WIB. Perkiraan tiba ±${menit} menit lagi.`;
  bump();
  return ok(`Permintaan terkirim ke ${j?.petugas_nama ?? "petugas"}`, {
    waUrl: waTarget ? waLink(waTarget, pesanWa) : undefined,
  });
}

export async function batalKawal(id: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  const { error } = await c.sb
    .from("environment_logs")
    .update({ status: "selesai", dibatalkan: true })
    .eq("id", id)
    .eq("kategori", "kawal_malam")
    .eq("pelapor_id", c.user.id);
  if (error) return gagal("Gagal membatalkan permintaan.");
  bump();
  return ok("Permintaan kawal dibatalkan");
}

/* ---------- Status log (SOS, kawal, laporan, utilitas) ---------- */
export async function setStatusLog(id: string, status: Status): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (!["aktif", "ditangani", "selesai"].includes(status)) return gagal("Status tidak valid.");
  const { error } = await c.sb.from("environment_logs").update({ status }).eq("id", id);
  if (error) return gagal(pesanDb(error.message, "Tidak bisa mengubah status ini."));
  bump();
  return ok(
    status === "selesai"
      ? "Ditandai selesai"
      : status === "ditangani"
        ? "Status diperbarui: sedang ditangani"
        : "Status diperbarui"
  );
}

export async function normalkanUtilitas(kategori: Kategori): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (!kategori.startsWith("utilitas_")) return gagal("Kategori tidak valid.");
  const { error } = await c.sb
    .from("environment_logs")
    .update({ status: "selesai" })
    .eq("kategori", kategori)
    .neq("status", "selesai");
  if (error) return gagal(pesanDb(error.message, "Gagal memulihkan status."));
  bump();
  return ok("Status kembali Normal untuk semua warga");
}

/* ---------- Laporan terstruktur ---------- */
export async function buatLaporan(i: {
  kat: "tamu" | "mencurigakan" | "utilitas";
  sub: "listrik" | "air" | "jalan";
  blok: string;
  ket: string;
  durasi: number;
}): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  const blok = i.blok.trim().slice(0, 30);
  const ket = i.ket.trim().slice(0, 300);
  if (!blok) return gagal("Isi nomor rumah atau blok lokasi.");
  if (!ket) return gagal("Tulis keterangan singkat.");
  const kategori: Kategori = i.kat === "utilitas" ? (`utilitas_${i.sub}` as Kategori) : i.kat;
  if (!["tamu", "mencurigakan", "utilitas_listrik", "utilitas_air", "utilitas_jalan"].includes(kategori)) {
    return gagal("Jenis laporan tidak valid.");
  }
  const { error } = await c.sb.from("environment_logs").insert({
    pelapor_id: c.user.id,
    kategori,
    lokasi_blok: blok,
    keterangan: ket,
    durasi_hari: kategori === "tamu" ? Math.min(7, Math.max(1, Math.round(i.durasi || 1))) : null,
  });
  if (error) {
    return gagal(
      pesanDb(error.message, "Laporan gagal dikirim. Pastikan akunmu sudah diverifikasi Ketua RT.")
    );
  }
  bump();
  return ok(
    kategori.startsWith("utilitas")
      ? "Laporan terkirim. Status di Beranda berubah menjadi Dilaporkan."
      : kategori === "tamu"
        ? "Laporan tamu tercatat (hanya terlihat petugas & Ketua RT)."
        : "Laporan terkirim ke petugas ronda."
  );
}

/* ---------- Titip rumah ---------- */
export async function titipRumah(i: {
  blok: string;
  pergi: string;
  pulang: string;
  kontak: string;
  catatan: string;
}): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (!i.blok.trim()) return gagal("Isi blok rumah.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.pergi) || !/^\d{4}-\d{2}-\d{2}$/.test(i.pulang)) {
    return gagal("Isi tanggal pergi dan pulang.");
  }
  if (i.pulang < i.pergi) return gagal("Tanggal pulang tidak boleh sebelum tanggal pergi.");
  if (digits(i.kontak).length < 8) return gagal("Isi kontak darurat keluarga (minimal 8 angka).");
  const { error } = await c.sb.from("vacant_houses").insert({
    resident_id: c.user.id,
    blok_rumah: i.blok.trim().slice(0, 20),
    tanggal_pergi: i.pergi,
    tanggal_pulang: i.pulang,
    kontak_darurat: i.kontak.trim().slice(0, 20),
    catatan: i.catatan.trim().slice(0, 250) || null,
  });
  if (error) return gagal("Titipan gagal disimpan. Pastikan akunmu sudah diverifikasi Ketua RT.");
  bump();
  return ok("Rumah dititipkan. Petugas akan memprioritaskan patroli.");
}

export async function sudahPulang(id: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  const { error } = await c.sb
    .from("vacant_houses")
    .update({ status: "selesai" })
    .eq("id", id)
    .eq("resident_id", c.user.id);
  if (error) return gagal("Gagal memperbarui status rumah.");
  bump();
  return ok("Selamat datang kembali! Status rumah dinonaktifkan.");
}

export async function tandaiDicek(id: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  const { error } = await c.sb
    .from("vacant_houses")
    .update({ terakhir_dicek: new Date().toISOString(), dicek_nama: c.me.nama })
    .eq("id", id);
  if (error) return gagal("Gagal menandai.");
  bump();
  return ok("Rumah ditandai sudah dicek");
}

/* ---------- Jadwal & Pos ---------- */
export async function ubahJadwal(hari: string, nama: string, wa: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (!nama.trim()) return gagal("Isi nama petugas.");
  if (digits(wa).length < 8) return gagal("Nomor WhatsApp tidak valid (format 628…).");
  const { data, error } = await c.sb
    .from("patrol_schedules")
    .update({ petugas_nama: nama.trim().slice(0, 40), petugas_wa: digits(wa) })
    .eq("hari", hari)
    .select("id");
  if (error || !data?.length) return gagal("Hanya Ketua RT yang dapat mengubah jadwal.");
  bump();
  return ok(`Jadwal ${hari} diperbarui`);
}

export async function setStatusPos(status: "Aman" | "Sedang Keliling"): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (status !== "Aman" && status !== "Sedang Keliling") return gagal("Status tidak valid.");
  const { data, error } = await c.sb
    .from("patrol_schedules")
    .update({ status_pos: status })
    .eq("hari", hariMalamIni())
    .select("id");
  if (error || !data?.length) return gagal("Hanya petugas atau Ketua RT yang dapat mengubah status pos.");
  await c.sb.from("environment_logs").insert({
    pelapor_id: c.user.id,
    kategori: "pos_update",
    lokasi_blok: "Pos",
    keterangan: `Pos dalam keadaan ${status}.`,
  });
  bump();
  return ok(`Status pos: ${status}`);
}

/* ---------- Khusus Ketua RT: Verifikasi & Kelola Akun ---------- */
export async function verifikasiWarga(id: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (c.me.peran !== "ketua_rt") return gagal("Hanya Ketua RT yang dapat memverifikasi akun.");
  const { data, error } = await c.sb
    .from("residents")
    .update({ terverifikasi: true })
    .eq("id", id)
    .select("nama");
  if (error || !data?.length) return gagal("Gagal memverifikasi akun.");
  bump();
  return ok(`${data[0].nama} terverifikasi`);
}

export async function buatAkunOlehRT(i: {
  nama: string;
  blok: string;
  wa: string;
  email: string;
  password: string;
  peran: "warga" | "petugas";
}): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (c.me.peran !== "ketua_rt") {
    return gagal("Akses ditolak. Hanya Ketua RT yang dapat membuat akun baru.");
  }

  const nama = i.nama.trim().slice(0, 60);
  const blok = i.blok.trim().slice(0, 20);
  const waClean = digits(i.wa);
  const email = i.email.trim().toLowerCase();
  const password = i.password;
  const peran: Peran = i.peran === "petugas" ? "petugas" : "warga";

  if (!nama || !blok) return gagal("Isi nama dan blok/nomor rumah.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return gagal("Format email tidak valid.");
  if (password.length < 8) return gagal("Kata sandi minimal 8 karakter.");
  if (waClean && (waClean.length < 8 || waClean.length > 16)) {
    return gagal("Nomor WhatsApp harus 8–16 angka (format 628…).");
  }

  const admin = createAdminClient();
  if (!admin) {
    return gagal(
      getAdminConfigStatus().reason ??
        "SUPABASE_SERVICE_ROLE_KEY belum diatur di environment server (.env.local / Vercel)."
    );
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      nama,
      blok_rumah: blok,
      no_wa: waClean || null,
    },
  });

  if (createErr || !created.user) {
    const msg = createErr?.message ?? "";
    if (msg.toLowerCase().includes("already")) {
      return gagal("Email tersebut sudah terdaftar.");
    }
    return gagal("Gagal membuat akun: " + (msg || "kesalahan server."));
  }

  // Trigger handle_new_user() otomatis membuat baris di public.residents.
  // Update lewat sesi Ketua RT (c.sb) agar tetap jalan meski service_role belum diberi GRANT INSERT.
  const { data: updated, error: upErr } = await c.sb
    .from("residents")
    .update({
      nama,
      blok_rumah: blok,
      no_wa: waClean || null,
      peran,
      terverifikasi: true,
    })
    .eq("id", created.user.id)
    .select("id");

  if (upErr || !updated?.length) {
    // Fallback jika baris belum terbentuk oleh trigger
    const { error: adminErr } = await admin
      .from("residents")
      .upsert(
        {
          id: created.user.id,
          nama,
          blok_rumah: blok,
          no_wa: waClean || null,
          peran,
          terverifikasi: true,
        },
        { onConflict: "id" }
      );

    if (adminErr) {
      return gagal(
        "Akun Auth dibuat tetapi profil warga gagal disimpan: " +
          (upErr?.message ?? adminErr.message) +
          ". Jalankan: grant select, insert, update, delete on table public.residents to service_role; di SQL Editor Supabase."
      );
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://jagagang.id";
  const labelRole = peran === "petugas" ? "Petugas Ronda" : "Warga";
  const pesanWa = `Halo ${nama} (${blok}), akun JagaGang (${labelRole}) Anda sudah dibuat oleh Ketua RT.\n\nAlamat: ${siteUrl}\nEmail: ${email}\nKata sandi: ${password}\n\nMohon simpan informasi ini dengan aman.`;

  bump();
  return ok(`Akun ${nama} (${labelRole}) berhasil dibuat`, {
    waUrl: waClean ? waLink(waClean, pesanWa) : undefined,
    akunBaru: {
      nama,
      email,
      password,
      blok,
      peran,
      wa: waClean || null,
    },
  });
}

export async function ubahPeranWarga(id: string, peranBaru: "warga" | "petugas"): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (c.me.peran !== "ketua_rt") return gagal("Hanya Ketua RT yang dapat mengubah peran.");
  if (id === c.user.id) return gagal("Anda tidak dapat mengubah peran Anda sendiri.");
  if (peranBaru !== "warga" && peranBaru !== "petugas") return gagal("Peran tidak valid.");

  const { data, error } = await c.sb
    .from("residents")
    .update({ peran: peranBaru, terverifikasi: true })
    .eq("id", id)
    .neq("peran", "ketua_rt")
    .select("nama");
  if (error || !data?.length) return gagal("Gagal mengubah peran akun.");
  bump();
  return ok(`${data[0].nama} kini berperan ${peranBaru === "petugas" ? "Petugas Ronda" : "Warga"}`);
}

export async function updateDataWarga(
  id: string,
  nama: string,
  blok: string,
  wa: string
): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (c.me.peran !== "ketua_rt") return gagal("Hanya Ketua RT yang dapat mengubah data warga.");
  const namaClean = nama.trim().slice(0, 60);
  const blokClean = blok.trim().slice(0, 20);
  const waClean = digits(wa);
  if (!namaClean || !blokClean) return gagal("Nama dan blok tidak boleh kosong.");
  if (waClean && (waClean.length < 8 || waClean.length > 16)) {
    return gagal("Nomor WhatsApp tidak valid (8–16 angka).");
  }
  const { error } = await c.sb
    .from("residents")
    .update({ nama: namaClean, blok_rumah: blokClean, no_wa: waClean || null })
    .eq("id", id);
  if (error) return gagal("Gagal memperbarui data warga.");
  bump();
  return ok("Data warga diperbarui");
}

export async function resetPasswordOlehRT(id: string, newPassword: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (c.me.peran !== "ketua_rt") return gagal("Hanya Ketua RT yang dapat mereset kata sandi.");
  if (newPassword.length < 8) return gagal("Kata sandi baru minimal 8 karakter.");

  const admin = createAdminClient();
  if (!admin) {
    return gagal(
      getAdminConfigStatus().reason ?? "SUPABASE_SERVICE_ROLE_KEY belum diatur di server."
    );
  }
  const { error } = await admin.auth.admin.updateUserById(id, { password: newPassword });
  if (error) return gagal("Gagal mereset kata sandi: " + error.message);
  return ok("Kata sandi berhasil diperbarui");
}

export async function hapusAkunOlehRT(id: string): Promise<Hasil> {
  const c = await ctx();
  if (!c) return NOAUTH;
  if (c.me.peran !== "ketua_rt") return gagal("Hanya Ketua RT yang dapat menghapus akun.");
  if (id === c.user.id) return gagal("Anda tidak dapat menghapus akun Ketua RT sendiri.");

  const admin = createAdminClient();
  if (!admin) {
    return gagal(
      getAdminConfigStatus().reason ?? "SUPABASE_SERVICE_ROLE_KEY belum diatur di server."
    );
  }
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) return gagal("Gagal menghapus akun: " + error.message);
  bump();
  return ok("Akun berhasil dihapus");
}
