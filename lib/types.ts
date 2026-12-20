export type Peran = "warga" | "petugas" | "ketua_rt";
export type Kategori =
  | "sos"
  | "kawal_malam"
  | "tamu"
  | "mencurigakan"
  | "utilitas_listrik"
  | "utilitas_air"
  | "utilitas_jalan"
  | "pos_update";
export type Status = "aktif" | "ditangani" | "selesai";

export interface Resident {
  id: string;
  nama: string;
  blok_rumah: string;
  no_wa: string | null;
  peran: Peran;
  terverifikasi: boolean;
  created_at?: string;
}

export interface EnvLog {
  id: string;
  pelapor_id: string;
  pelapor_nama: string;
  pelapor_blok: string;
  kategori: Kategori;
  lokasi_blok: string;
  keterangan: string;
  status: Status;
  menit_tiba: number | null;
  durasi_hari: number | null;
  privat: boolean;
  dibatalkan: boolean;
  created_at: string;
}

export interface Jadwal {
  id: string;
  hari: string;
  petugas_nama: string;
  petugas_wa: string;
  status_pos: "Aman" | "Sedang Keliling";
  updated_at: string;
}

export interface Rumah {
  id: string;
  resident_id: string;
  blok_rumah: string;
  tanggal_pergi: string;
  tanggal_pulang: string;
  kontak_darurat: string;
  catatan: string | null;
  status: "aktif" | "selesai";
  terakhir_dicek: string | null;
  dicek_nama: string | null;
  pemilik?: { nama: string } | null;
}

export interface UtilRow {
  kategori: Kategori;
  log_id: string | null;
  keterangan: string | null;
  lokasi_blok: string | null;
  status: Status | null;
  created_at: string | null;
  normal: boolean;
}

export interface AkunBaru {
  nama: string;
  email: string;
  password: string;
  blok: string;
  peran: Peran;
  wa: string | null;
}

/** Hasil standar server action */
export interface Hasil {
  ok: boolean;
  pesan: string;
  waUrl?: string;
  akunBaru?: AkunBaru;
}
