"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  buatAkunOlehRT,
  hapusAkunOlehRT,
  normalkanUtilitas,
  resetPasswordOlehRT,
  setStatusLog,
  ubahJadwal,
  ubahPeranWarga,
  updateDataWarga,
  verifikasiWarga,
} from "@/app/actions";
import { Sheet } from "./Sheet";
import { ConfirmButton } from "./ConfirmButton";
import { Icon } from "./Icon";
import { useRun } from "./useRun";
import { useToast } from "./Toast";
import { ago, fmtJam, UTIL } from "@/lib/format";
import type { AkunBaru, EnvLog, Jadwal, Resident, Rumah } from "@/lib/types";

function generatePassword(len = 10) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function PanelKetuaRT({
  meId,
  adminReady,
  utilLogs,
  otherLogs,
  residents,
  jadwal,
  rumahAktifCount,
}: {
  meId: string;
  adminReady: boolean;
  utilLogs: EnvLog[];
  otherLogs: EnvLog[];
  residents: Resident[];
  jadwal: Jadwal[];
  rumahAktifCount: number;
  rumahList: Rumah[];
}) {
  const [tab, setTab] = useState<"ringkasan" | "akun" | "jadwal">("ringkasan");
  const { run, pending } = useRun();
  const toast = useToast();

  // Filter akun
  const [filterAkun, setFilterAkun] = useState<"semua" | "pending" | "warga" | "petugas" | "ketua_rt">("semua");
  const [cari, setCari] = useState("");

  // Modal buat akun baru
  const [openBuat, setOpenBuat] = useState(false);
  const [bNama, setBNama] = useState("");
  const [bBlok, setBBlok] = useState("");
  const [bWa, setBWa] = useState("");
  const [bEmail, setBEmail] = useState("");
  const [bPass, setBPass] = useState("");
  const [bPeran, setBPeran] = useState<"warga" | "petugas">("warga");
  const [bErr, setBErr] = useState("");
  const [hasilAkun, setHasilAkun] = useState<{ akun: AkunBaru; waUrl?: string } | null>(null);

  // Modal edit data warga
  const [editWarga, setEditWarga] = useState<Resident | null>(null);
  const [ewNama, setEwNama] = useState("");
  const [ewBlok, setEwBlok] = useState("");
  const [ewWa, setEwWa] = useState("");
  const [ewErr, setEwErr] = useState("");

  // Modal reset password
  const [resetTarget, setResetTarget] = useState<Resident | null>(null);
  const [newPass, setNewPass] = useState("");
  const [rpErr, setRpErr] = useState("");

  // Modal edit jadwal
  const [editJadwal, setEditJadwal] = useState<Jadwal | null>(null);
  const [jNama, setJNama] = useState("");
  const [jWa, setJWa] = useState("");
  const [jErr, setJErr] = useState("");

  const menungguUtil = utilLogs.filter((l) => l.status === "aktif");
  const gangguanAktif = utilLogs.filter((l) => l.status === "ditangani");
  const belumVerif = residents.filter((r) => !r.terverifikasi && r.peran === "warga");
  const totalPetugas = residents.filter((r) => r.peran === "petugas").length;

  const filteredResidents = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return residents.filter((r) => {
      if (filterAkun === "pending" && (r.terverifikasi || r.peran !== "warga")) return false;
      if (filterAkun === "warga" && r.peran !== "warga") return false;
      if (filterAkun === "petugas" && r.peran !== "petugas") return false;
      if (filterAkun === "ketua_rt" && r.peran !== "ketua_rt") return false;
      if (!q) return true;
      return r.nama.toLowerCase().includes(q) || r.blok_rumah.toLowerCase().includes(q);
    });
  }, [residents, filterAkun, cari]);

  function bukaBuatAkun() {
    setBNama("");
    setBBlok("");
    setBWa("");
    setBEmail("");
    setBPass(generatePassword(10));
    setBPeran("warga");
    setBErr("");
    setOpenBuat(true);
  }

  function submitBuatAkun(e: React.FormEvent) {
    e.preventDefault();
    if (!bNama.trim() || !bBlok.trim()) return setBErr("Isi nama dan blok/nomor rumah.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bEmail.trim())) return setBErr("Format email tidak valid.");
    if (bPass.length < 8) return setBErr("Kata sandi minimal 8 karakter.");
    setBErr("");
    run(
      () =>
        buatAkunOlehRT({
          nama: bNama,
          blok: bBlok,
          wa: bWa,
          email: bEmail,
          password: bPass,
          peran: bPeran,
        }),
      (r) => {
        setOpenBuat(false);
        if (r.akunBaru) setHasilAkun({ akun: r.akunBaru, waUrl: r.waUrl });
      }
    );
  }

  function copyCreds(a: AkunBaru) {
    const teks = `Akun JagaGang (${a.peran === "petugas" ? "Petugas Ronda" : "Warga"})\nNama: ${a.nama} (${a.blok})\nEmail: ${a.email}\nKata sandi: ${a.password}`;
    navigator.clipboard?.writeText(teks).then(
      () => toast("Kredensial akun disalin"),
      () => toast("Gagal menyalin otomatis")
    );
  }

  function bukaEditWarga(w: Resident) {
    setEditWarga(w);
    setEwNama(w.nama);
    setEwBlok(w.blok_rumah);
    setEwWa(w.no_wa ?? "");
    setEwErr("");
  }

  function submitEditWarga(e: React.FormEvent) {
    e.preventDefault();
    if (!ewNama.trim() || !ewBlok.trim()) return setEwErr("Nama dan blok tidak boleh kosong.");
    setEwErr("");
    run(
      () => updateDataWarga(editWarga!.id, ewNama, ewBlok, ewWa),
      () => setEditWarga(null)
    );
  }

  function submitResetPass(e: React.FormEvent) {
    e.preventDefault();
    if (newPass.length < 8) return setRpErr("Kata sandi minimal 8 karakter.");
    setRpErr("");
    run(
      () => resetPasswordOlehRT(resetTarget!.id, newPass),
      () => {
        setResetTarget(null);
        setNewPass("");
      }
    );
  }

  function submitJadwal(e: React.FormEvent) {
    e.preventDefault();
    if (!jNama.trim()) return setJErr("Isi nama petugas.");
    if (jWa.replace(/\D/g, "").length < 8) return setJErr("Nomor WA tidak valid (format 628…).");
    setJErr("");
    run(
      () => ubahJadwal(editJadwal!.hari, jNama, jWa),
      () => setEditJadwal(null)
    );
  }

  return (
    <div className="stack">
      <div className="row between">
        <Link href="/" className="iconBtn" aria-label="Kembali ke Beranda">
          <Icon n="chevronLeft" />
          <span>Beranda</span>
        </Link>
        <span className="roleTag">Panel Ketua RT</span>
      </div>

      {/* Ringkasan Statistik */}
      <div className="statGrid">
        <div className="statCard">
          <div className="statVal">{residents.length}</div>
          <div className="statLbl">Total Akun ({totalPetugas} petugas)</div>
        </div>
        <div className={`statCard ${belumVerif.length > 0 ? "warn" : "ok"}`}>
          <div className="statVal">{belumVerif.length}</div>
          <div className="statLbl">Menunggu Verifikasi</div>
        </div>
        <div className={`statCard ${menungguUtil.length + gangguanAktif.length > 0 ? "issue" : "ok"}`}>
          <div className="statVal">{menungguUtil.length + gangguanAktif.length}</div>
          <div className="statLbl">Utilitas Dilaporkan/Gangguan</div>
        </div>
        <div className="statCard">
          <div className="statVal">{rumahAktifCount}</div>
          <div className="statLbl">Rumah Kosong Aktif</div>
        </div>
      </div>

      <div className="seg three" role="tablist" aria-label="Menu Panel Ketua RT">
        <button
          type="button"
          aria-pressed={tab === "ringkasan"}
          onClick={() => setTab("ringkasan")}
        >
          Utilitas
        </button>
        <button
          type="button"
          aria-pressed={tab === "akun"}
          onClick={() => setTab("akun")}
        >
          Akun ({residents.length})
        </button>
        <button
          type="button"
          aria-pressed={tab === "jadwal"}
          onClick={() => setTab("jadwal")}
        >
          Jadwal
        </button>
      </div>

      {/* ===== TAB 1: UTILITAS & PANTAUAN (sesuai panel_ketua_rt_jagagang) ===== */}
      {tab === "ringkasan" && (
        <div className="stack">
          <section aria-label="Laporan Utilitas Menunggu Verifikasi">
            <div className="secLabel">
              Laporan Utilitas Menunggu Verifikasi ({menungguUtil.length})
            </div>
            {menungguUtil.length === 0 ? (
              <div className="card">
                <p className="muted">Tidak ada laporan utilitas yang menunggu verifikasi.</p>
              </div>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {menungguUtil.map((l) => {
                  const u = UTIL[l.kategori];
                  return (
                    <article key={l.id} className="card warnCard">
                      <div className="row between" style={{ alignItems: "flex-start" }}>
                        <div>
                          <h3>
                            {u?.n ?? "Utilitas"} — {l.keterangan}
                          </h3>
                          <p className="muted" style={{ marginTop: 4 }}>
                            Dilaporkan oleh {l.pelapor_nama} (Blok {l.lokasi_blok}) • {fmtJam(l.created_at)} WIB
                          </p>
                        </div>
                        <span className="pill warn">Dilaporkan</span>
                      </div>
                      <div className="grid2" style={{ marginTop: 12 }}>
                        <button
                          type="button"
                          className="btn sm"
                          disabled={pending}
                          onClick={() => run(() => setStatusLog(l.id, "ditangani"))}
                        >
                          Konfirmasi Gangguan
                        </button>
                        <ConfirmButton
                          className="okBtn sm"
                          label="Tandai Normal"
                          title="Tandai Normal?"
                          message="Laporan akan ditutup dan status utilitas di Beranda kembali Normal."
                          okLabel="Ya, Normal"
                          onConfirm={() => run(() => normalkanUtilitas(l.kategori))}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-label="Gangguan Aktif">
            <div className="secLabel">Gangguan Aktif ({gangguanAktif.length})</div>
            {gangguanAktif.length === 0 ? (
              <div className="card">
                <p className="muted">Seluruh utilitas lingkungan dalam kondisi Normal.</p>
              </div>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {gangguanAktif.map((l) => {
                  const u = UTIL[l.kategori];
                  return (
                    <article key={l.id} className="card issueCard">
                      <div className="row between" style={{ alignItems: "flex-start" }}>
                        <div>
                          <h3>
                            {u?.n ?? "Utilitas"} — {l.keterangan}
                          </h3>
                          <p className="muted" style={{ marginTop: 4 }}>
                            Lokasi Blok {l.lokasi_blok} • {ago(l.created_at)}
                          </p>
                        </div>
                        <span className="pill issue">Gangguan</span>
                      </div>
                      <div style={{ marginTop: 12 }}>
                        <ConfirmButton
                          className="okBtn sm full"
                          label="Tandai Normal"
                          title={`Pulihkan ${u?.n ?? "Utilitas"}?`}
                          message="Status di Beranda akan kembali Normal untuk seluruh warga."
                          okLabel="Ya, Normal"
                          onConfirm={() => run(() => normalkanUtilitas(l.kategori))}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section aria-label="Laporan Keamanan dan Tamu Aktif">
            <div className="secLabel">Laporan Keamanan &amp; Tamu Aktif ({otherLogs.length})</div>
            {otherLogs.length === 0 ? (
              <div className="card">
                <p className="muted">Tidak ada laporan tamu atau aktivitas mencurigakan aktif.</p>
              </div>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {otherLogs.map((l) => (
                  <article key={l.id} className="card accent">
                    <div className="row between" style={{ alignItems: "flex-start" }}>
                      <div>
                        <h3>
                          {l.kategori === "tamu" ? "Tamu Menginap" : "Mencurigakan"} · Blok {l.lokasi_blok}
                        </h3>
                        <p style={{ fontSize: "0.84rem", marginTop: 3, color: "#dce2ee" }}>
                          {l.keterangan}
                        </p>
                        <p className="muted" style={{ marginTop: 4 }}>
                          {l.pelapor_nama} • {ago(l.created_at)}
                        </p>
                      </div>
                      <span className={`pill ${l.status === "aktif" ? "warn" : "gold"}`}>
                        {l.status === "aktif" ? "Baru" : "Ditangani"}
                      </span>
                    </div>
                    <div className="row" style={{ marginTop: 10 }}>
                      <button
                        type="button"
                        className="btn okBtn sm"
                        disabled={pending}
                        onClick={() => run(() => setStatusLog(l.id, "selesai"))}
                      >
                        Tandai Selesai
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="grid2">
            <Link href="/titip-rumah" className="btn plain sm">
              <Icon n="lock" />
              Rumah Kosong ({rumahAktifCount})
            </Link>
            <button type="button" className="btn sm" onClick={() => setTab("akun")}>
              <Icon n="userPlus" />
              Buat Akun
            </button>
          </div>
        </div>
      )}

      {/* ===== TAB 2: KELOLA AKUN (HANYA PAK RT BISA BUAT AKUN) ===== */}
      {tab === "akun" && (
        <div className="stack">
          {!adminReady && (
            <div className="notice">
              <Icon n="alert" />
              <div>
                <b>SUPABASE_SERVICE_ROLE_KEY belum diatur. </b>
                Tambahkan kunci tersebut ke <code>.env.local</code> atau environment Vercel agar Pak RT dapat membuat akun, mereset sandi, dan menghapus akun langsung dari sini.
              </div>
            </div>
          )}

          <button type="button" className="btn full" onClick={bukaBuatAkun}>
            <Icon n="userPlus" />
            Buat Akun Warga / Petugas Baru
          </button>

          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="cari-warga" className="sr">Cari nama atau blok</label>
            <input
              id="cari-warga"
              type="text"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama atau blok (mis. Budi / C-05)..."
            />
          </div>

          <div className="chips" role="group" aria-label="Filter akun">
            {(
              [
                ["semua", "Semua"],
                ["pending", `Belum Verif (${belumVerif.length})`],
                ["warga", "Warga"],
                ["petugas", "Petugas"],
                ["ketua_rt", "Ketua RT"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className="chip"
                aria-pressed={filterAkun === k}
                onClick={() => setFilterAkun(k)}
              >
                {lbl}
              </button>
            ))}
          </div>

          {filteredResidents.length === 0 ? (
            <p className="empty">Tidak ada akun yang cocok dengan filter.</p>
          ) : (
            <ul className="list">
              {filteredResidents.map((w) => {
                const isSelf = w.id === meId;
                const isKetua = w.peran === "ketua_rt";
                const roleLabel = isKetua ? "Ketua RT" : w.peran === "petugas" ? "Petugas" : "Warga";
                return (
                  <li key={w.id} className="item">
                    <div className="row between" style={{ alignItems: "flex-start" }}>
                      <div className="row" style={{ gap: 10 }}>
                        <div className="avatarGold">
                          <Icon n={isKetua ? "shieldCheck" : w.peran === "petugas" ? "shield" : "user"} />
                        </div>
                        <div>
                          <h3>
                            {w.nama} {isSelf && <span className="muted">(Anda)</span>}
                          </h3>
                          <p className="muted">
                            Blok {w.blok_rumah}
                            {w.no_wa ? ` · WA ${w.no_wa}` : ""}
                          </p>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                        <span className={`pill ${isKetua ? "gold" : w.peran === "petugas" ? "ok" : "muted"}`}>
                          {roleLabel}
                        </span>
                        {!w.terverifikasi && w.peran === "warga" && (
                          <span className="pill warn">Belum Verif</span>
                        )}
                      </div>
                    </div>

                    <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
                      {!w.terverifikasi && w.peran === "warga" && (
                        <button
                          type="button"
                          className="btn sm"
                          disabled={pending}
                          onClick={() => run(() => verifikasiWarga(w.id))}
                        >
                          Verifikasi
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn plain sm"
                        onClick={() => bukaEditWarga(w)}
                      >
                        Edit
                      </button>
                      {!isKetua && !isSelf && (
                        <button
                          type="button"
                          className="btn plain sm"
                          disabled={pending}
                          onClick={() =>
                            run(() =>
                              ubahPeranWarga(w.id, w.peran === "petugas" ? "warga" : "petugas")
                            )
                          }
                        >
                          {w.peran === "petugas" ? "→ Warga" : "→ Petugas"}
                        </button>
                      )}
                      {!isSelf && adminReady && (
                        <button
                          type="button"
                          className="btn plain sm"
                          onClick={() => {
                            setResetTarget(w);
                            setNewPass(generatePassword(10));
                            setRpErr("");
                          }}
                        >
                          Reset Sandi
                        </button>
                      )}
                      {!isKetua && !isSelf && adminReady && (
                        <ConfirmButton
                          className="danger sm"
                          label={<Icon n="trash" />}
                          title={`Hapus akun ${w.nama}?`}
                          message="Akun dan akses login warga ini akan dihapus permanen."
                          okLabel="Ya, Hapus"
                          danger
                          onConfirm={() => run(() => hapusAkunOlehRT(w.id))}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* ===== TAB 3: JADWAL RONDA ===== */}
      {tab === "jadwal" && (
        <div className="stack">
          <p className="muted">Kelola nama dan nomor WhatsApp petugas ronda Senin–Minggu.</p>
          <ul className="list">
            {jadwal.map((j) => (
              <li key={j.id} className="item">
                <div className="row between">
                  <div>
                    <h3>{j.hari}</h3>
                    <p style={{ fontWeight: 700, color: "#f6ead0", marginTop: 2 }}>{j.petugas_nama}</p>
                    <p className="muted">WA: {j.petugas_wa} · Status pos: {j.status_pos}</p>
                  </div>
                  <button
                    type="button"
                    className="btn sm"
                    style={{ flex: "none" }}
                    onClick={() => {
                      setEditJadwal(j);
                      setJNama(j.petugas_nama);
                      setJWa(j.petugas_wa);
                      setJErr("");
                    }}
                  >
                    Ubah
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ===== SHEET: BUAT AKUN BARU ===== */}
      <Sheet
        open={openBuat}
        onClose={() => setOpenBuat(false)}
        title="Buat Akun Baru"
        subtitle="Hanya Ketua RT yang dapat membuat akun warga atau petugas."
      >
        <form onSubmit={submitBuatAkun} noValidate>
          <div className="field">
            <label>Peran akun</label>
            <div className="seg">
              <button type="button" aria-pressed={bPeran === "warga"} onClick={() => setBPeran("warga")}>
                Warga
              </button>
              <button type="button" aria-pressed={bPeran === "petugas"} onClick={() => setBPeran("petugas")}>
                Petugas Ronda
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="bn">Nama lengkap / panggilan</label>
            <input
              id="bn"
              type="text"
              value={bNama}
              maxLength={60}
              placeholder="Contoh: Budi Santoso"
              onChange={(e) => setBNama(e.target.value)}
            />
          </div>

          <div className="grid2">
            <div className="field">
              <label htmlFor="bb">Blok / No. rumah</label>
              <input
                id="bb"
                type="text"
                value={bBlok}
                maxLength={20}
                placeholder="C-05"
                onChange={(e) => setBBlok(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="bw">No. WhatsApp</label>
              <input
                id="bw"
                type="tel"
                inputMode="tel"
                value={bWa}
                maxLength={16}
                placeholder="62812…"
                onChange={(e) => setBWa(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="be">Email untuk login</label>
            <input
              id="be"
              type="email"
              inputMode="email"
              value={bEmail}
              placeholder="warga@email.com"
              onChange={(e) => setBEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="bp">Kata sandi sementara (min. 8 karakter)</label>
            <div className="row" style={{ gap: 8 }}>
              <input
                id="bp"
                type="text"
                value={bPass}
                onChange={(e) => setBPass(e.target.value)}
              />
              <button
                type="button"
                className="btn plain sm"
                style={{ flex: "none" }}
                onClick={() => setBPass(generatePassword(10))}
              >
                Acak
              </button>
            </div>
          </div>

          {bErr && <p className="err" role="alert">{bErr}</p>}

          <div className="acts">
            <button type="button" className="btn plain" onClick={() => setOpenBuat(false)}>
              Batal
            </button>
            <button type="submit" className="btn" disabled={pending}>
              {pending ? "Membuat..." : "Buat Akun"}
            </button>
          </div>
        </form>
      </Sheet>

      {/* ===== SHEET: KREDENSIAL AKUN BARU ===== */}
      <Sheet
        open={!!hasilAkun}
        onClose={() => setHasilAkun(null)}
        title="Akun Berhasil Dibuat"
        subtitle="Bagikan data login ini kepada warga atau petugas bersangkutan."
      >
        {hasilAkun && (
          <div className="stack" style={{ gap: 12 }}>
            <div className="card accent" style={{ fontSize: "0.875rem" }}>
              <div><span className="muted">Nama:</span> <b>{hasilAkun.akun.nama}</b> (Blok {hasilAkun.akun.blok})</div>
              <div style={{ marginTop: 4 }}><span className="muted">Peran:</span> <b>{hasilAkun.akun.peran === "petugas" ? "Petugas Ronda" : "Warga"}</b></div>
              <div style={{ marginTop: 4 }}><span className="muted">Email:</span> <code>{hasilAkun.akun.email}</code></div>
              <div style={{ marginTop: 4 }}><span className="muted">Kata sandi:</span> <code>{hasilAkun.akun.password}</code></div>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {hasilAkun.waUrl && (
                <a
                  className="btn full"
                  href={hasilAkun.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon n="chat" />
                  Kirim Login via WhatsApp
                </a>
              )}
              <button
                type="button"
                className="btn plain full"
                onClick={() => copyCreds(hasilAkun.akun)}
              >
                <Icon n="copy" />
                Salin Email &amp; Kata Sandi
              </button>
              <button
                type="button"
                className="btn plain full"
                onClick={() => setHasilAkun(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Sheet>

      {/* ===== SHEET: EDIT DATA WARGA ===== */}
      <Sheet
        open={!!editWarga}
        onClose={() => setEditWarga(null)}
        title={`Edit ${editWarga?.nama ?? ""}`}
      >
        <form onSubmit={submitEditWarga} noValidate>
          <div className="field">
            <label htmlFor="ewn">Nama</label>
            <input id="ewn" type="text" value={ewNama} maxLength={60} onChange={(e) => setEwNama(e.target.value)} />
          </div>
          <div className="grid2">
            <div className="field">
              <label htmlFor="ewb">Blok / No. rumah</label>
              <input id="ewb" type="text" value={ewBlok} maxLength={20} onChange={(e) => setEwBlok(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="eww">No. WhatsApp</label>
              <input id="eww" type="tel" inputMode="tel" value={ewWa} maxLength={16} onChange={(e) => setEwWa(e.target.value)} />
            </div>
          </div>
          {ewErr && <p className="err" role="alert">{ewErr}</p>}
          <div className="acts">
            <button type="button" className="btn plain" onClick={() => setEditWarga(null)}>Batal</button>
            <button type="submit" className="btn" disabled={pending}>Simpan</button>
          </div>
        </form>
      </Sheet>

      {/* ===== SHEET: RESET PASSWORD ===== */}
      <Sheet
        open={!!resetTarget}
        onClose={() => setResetTarget(null)}
        title={`Reset Sandi ${resetTarget?.nama ?? ""}`}
        subtitle="Masukkan kata sandi baru (minimal 8 karakter)."
      >
        <form onSubmit={submitResetPass} noValidate>
          <div className="field">
            <label htmlFor="rpw">Kata sandi baru</label>
            <div className="row" style={{ gap: 8 }}>
              <input id="rpw" type="text" value={newPass} onChange={(e) => setNewPass(e.target.value)} />
              <button
                type="button"
                className="btn plain sm"
                style={{ flex: "none" }}
                onClick={() => setNewPass(generatePassword(10))}
              >
                Acak
              </button>
            </div>
          </div>
          {rpErr && <p className="err" role="alert">{rpErr}</p>}
          <div className="acts">
            <button type="button" className="btn plain" onClick={() => setResetTarget(null)}>Batal</button>
            <button type="submit" className="btn" disabled={pending}>Simpan Sandi</button>
          </div>
        </form>
      </Sheet>

      {/* ===== SHEET: EDIT JADWAL ===== */}
      <Sheet
        open={!!editJadwal}
        onClose={() => setEditJadwal(null)}
        title={`Ubah Jadwal ${editJadwal?.hari ?? ""}`}
      >
        <form onSubmit={submitJadwal} noValidate>
          <div className="field">
            <label htmlFor="rtjn">Nama petugas</label>
            <input id="rtjn" type="text" value={jNama} maxLength={40} onChange={(e) => setJNama(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="rtjw">Nomor WhatsApp (format 628…)</label>
            <input id="rtjw" type="tel" inputMode="tel" value={jWa} maxLength={20} onChange={(e) => setJWa(e.target.value)} />
          </div>
          {jErr && <p className="err" role="alert">{jErr}</p>}
          <div className="acts">
            <button type="button" className="btn plain" onClick={() => setEditJadwal(null)}>Batal</button>
            <button type="submit" className="btn" disabled={pending}>Simpan</button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
