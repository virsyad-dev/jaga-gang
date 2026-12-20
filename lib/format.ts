import type { EnvLog, Kategori } from "./types";

export const TZ = "Asia/Jakarta";
export const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export const KAT_LABEL: Record<Kategori, string> = {
  sos: "Darurat SOS",
  kawal_malam: "Kawal malam",
  tamu: "Tamu menginap",
  mencurigakan: "Aktivitas mencurigakan",
  utilitas_listrik: "Gangguan listrik",
  utilitas_air: "Gangguan air",
  utilitas_jalan: "Gangguan akses jalan",
  pos_update: "Konfirmasi pos",
};

export const UTIL: Record<string, { n: string; i: string }> = {
  utilitas_listrik: { n: "Listrik", i: "bolt" },
  utilitas_air: { n: "Air", i: "drop" },
  utilitas_jalan: { n: "Jalan", i: "road" },
};

export const digits = (s: string | null | undefined) => String(s ?? "").replace(/\D/g, "");
export const waLink = (no: string, teks: string) =>
  `https://wa.me/${digits(no)}?text=${encodeURIComponent(teks)}`;

export function fmtJam(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TZ,
  })
    .format(new Date(iso))
    .replace(":", ".");
}

export function tgl(d: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(d + "T00:00:00Z"));
}

export function tglPendek(d: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(d + "T00:00:00Z"));
}

export function ago(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} mnt lalu`;
  const j = Math.round(m / 60);
  return j < 24 ? `${j} jam lalu` : `${Math.round(j / 24)} hari lalu`;
}

/** Nama hari "malam ini": sebelum pukul 06.00 masih dihitung shift hari sebelumnya. */
export function hariMalamIni() {
  const d = new Date(Date.now() - 6 * 3600 * 1000);
  const w = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: TZ }).format(d);
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/** Status utilitas 3 tingkat sesuai design Nusantara: Normal / Dilaporkan / Gangguan */
export function statusUtilitas(normal: boolean, status: string | null): [string, "ok" | "warn" | "issue"] {
  if (normal || status === "selesai") return ["Normal", "ok"];
  if (status === "aktif") return ["Dilaporkan", "warn"];
  return ["Gangguan", "issue"];
}

export function labelStatus(l: Pick<EnvLog, "kategori" | "status" | "dibatalkan">): [string, string] {
  if (l.kategori === "kawal_malam") {
    if (l.status === "aktif") return ["Menunggu Petugas", "warn"];
    if (l.status === "ditangani") return ["Petugas Menuju Gerbang", "gold"];
    return l.dibatalkan ? ["Dibatalkan", "muted"] : ["Selesai", "ok"];
  }
  if (l.kategori.startsWith("utilitas")) {
    if (l.status === "selesai") return ["Normal", "ok"];
    if (l.status === "aktif") return ["Dilaporkan", "warn"];
    return ["Gangguan", "issue"];
  }
  return l.status === "aktif" ? ["Baru", "warn"] : l.status === "ditangani" ? ["Ditangani", "gold"] : ["Selesai", "ok"];
}

export function judulLog(l: EnvLog) {
  if (l.kategori === "kawal_malam") return `Kawal dari gerbang · ${l.pelapor_nama}`;
  if (l.kategori === "sos") return `SOS dari ${l.pelapor_nama} (${l.pelapor_blok})`;
  if (l.kategori === "pos_update") return KAT_LABEL.pos_update;
  return `${KAT_LABEL[l.kategori]} · ${l.lokasi_blok}`;
}
