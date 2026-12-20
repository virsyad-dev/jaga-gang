"use client";
import Link from "next/link";
import { useState } from "react";
import { ubahJadwal, verifikasiWarga } from "@/app/actions";
import { Sheet } from "./Sheet";
import { Icon } from "./Icon";
import { Pill } from "./LogCard";
import { useRun } from "./useRun";
import { ago, judulLog, waLink } from "@/lib/format";
import type { EnvLog, Jadwal, Peran, Resident } from "@/lib/types";

const FILTER: [string, string, string[] | null][] = [
  ["semua", "Semua", null],
  ["darurat", "Darurat", ["sos", "kawal_malam"]],
  ["laporan", "Laporan", ["tamu", "mencurigakan"]],
  ["utilitas", "Utilitas", ["utilitas_listrik", "utilitas_air", "utilitas_jalan"]],
  ["pos", "Pos", ["pos_update"]],
];

const logIcon = (k: string) =>
  k === "sos"
    ? "alert"
    : k === "kawal_malam"
      ? "walk"
      : k === "tamu"
        ? "users"
        : k === "mencurigakan"
          ? "eye"
          : k === "pos_update"
            ? "shield"
            : k === "utilitas_listrik"
              ? "bolt"
              : k === "utilitas_air"
                ? "drop"
                : "road";

export function JadwalLog({
  jadwal,
  logs,
  peran,
  hariIni,
  belumVerifikasi,
  namaSaya,
}: {
  jadwal: Jadwal[];
  logs: EnvLog[];
  peran: Peran;
  hariIni: string;
  belumVerifikasi: Resident[];
  namaSaya: string;
}) {
  const [tab, setTab] = useState<"jadwal" | "log">("jadwal");
  const [filter, setFilter] = useState("semua");
  const [edit, setEdit] = useState<Jadwal | null>(null);
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [err, setErr] = useState("");
  const { run, pending } = useRun();
  const ketua = peran === "ketua_rt";
  const cur = FILTER.find((f) => f[0] === filter) ?? FILTER[0];
  const items = logs.filter((l) => !cur[2] || cur[2].includes(l.kategori));

  function bukaEdit(j: Jadwal) {
    setEdit(j);
    setNama(j.petugas_nama);
    setWa(j.petugas_wa);
    setErr("");
  }

  function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) return setErr("Isi nama petugas.");
    if (wa.replace(/\D/g, "").length < 8)
      return setErr("Isi nomor WhatsApp yang valid (format 628…).");
    run(
      () => ubahJadwal(edit!.hari, nama, wa),
      () => setEdit(null)
    );
  }

  return (
    <div className="stack">
      <div className="seg" role="group" aria-label="Pilih tampilan">
        <button type="button" aria-pressed={tab === "jadwal"} onClick={() => setTab("jadwal")}>
          Jadwal Ronda
        </button>
        <button type="button" aria-pressed={tab === "log"} onClick={() => setTab("log")}>
          Riwayat
        </button>
      </div>

      {tab === "jadwal" ? (
        <>
          <p className="muted">
            {ketua
              ? "Sebagai Ketua RT, Anda dapat mengubah jadwal petugas harian dan mengelola akun dari Panel RT."
              : "Jadwal jaga mingguan lingkungan. Perubahan jadwal dikelola oleh Ketua RT."}
          </p>

          <ul className="list">
            {jadwal.map((j) => (
              <li key={j.id} className={`item ${j.hari === hariIni ? "today" : ""}`}>
                <div className="row between">
                  <h3>{j.hari}</h3>
                  {j.hari === hariIni && <span className="pill gold">Malam ini</span>}
                </div>
                <p style={{ fontSize: "0.975rem", fontWeight: 700, color: "#f6ead0", marginTop: 4 }}>
                  {j.petugas_nama}
                </p>
                <div className="row" style={{ marginTop: 10 }}>
                  <a
                    className="btn plain sm"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={waLink(
                      j.petugas_wa,
                      `Halo ${j.petugas_nama}, saya ${namaSaya} dari JagaGang.`
                    )}
                  >
                    <Icon n="chat" />
                    WhatsApp
                  </a>
                  {ketua && (
                    <button type="button" className="btn sm" onClick={() => bukaEdit(j)}>
                      Ubah
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {ketua && (
            <section className="card">
              <div className="row between" style={{ marginBottom: 8 }}>
                <h2 style={{ margin: 0 }}>Verifikasi warga ({belumVerifikasi.length})</h2>
                <Link href="/ketua-rt" className="gold" style={{ fontSize: "0.8rem", fontWeight: 700 }}>
                  Buka Panel RT →
                </Link>
              </div>
              {belumVerifikasi.length === 0 ? (
                <p className="muted">Semua akun warga sudah terverifikasi.</p>
              ) : (
                <ul className="list">
                  {belumVerifikasi.map((w) => (
                    <li key={w.id} className="row between">
                      <div>
                        <div style={{ fontWeight: 700 }}>{w.nama}</div>
                        <div className="muted">Blok {w.blok_rumah}</div>
                      </div>
                      <button
                        type="button"
                        className="btn sm"
                        style={{ flex: "none" }}
                        disabled={pending}
                        onClick={() => run(() => verifikasiWarga(w.id))}
                      >
                        Verifikasi
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      ) : (
        <>
          <div className="chips" role="group" aria-label="Saring riwayat">
            {FILTER.map((f) => (
              <button
                key={f[0]}
                type="button"
                className="chip"
                aria-pressed={filter === f[0]}
                onClick={() => setFilter(f[0])}
              >
                {f[1]}
              </button>
            ))}
          </div>

          {items.length ? (
            <ul className="list">
              {items.map((l) => (
                <li key={l.id} className="item">
                  <div className="row" style={{ alignItems: "flex-start" }}>
                    <div className={`avatarGold ${l.kategori === "sos" ? "sos" : ""}`}>
                      <Icon n={logIcon(l.kategori)} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row between" style={{ alignItems: "flex-start" }}>
                        <h3>{judulLog(l)}</h3>
                        <Pill log={l} />
                      </div>
                      <p>{l.keterangan}</p>
                      <div className="muted" style={{ marginTop: 4 }}>
                        {l.kategori === "pos_update" || l.kategori === "kawal_malam"
                          ? ""
                          : `${l.pelapor_nama} · `}
                        {ago(l.created_at)}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">Belum ada aktivitas untuk filter ini.</p>
          )}

          {peran === "warga" && (
            <p className="tip">
              Laporan tamu menginap dan permintaan kawal milik warga lain tidak ditampilkan di riwayat warga.
            </p>
          )}
        </>
      )}

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={`Ubah Jadwal ${edit?.hari ?? ""}`}>
        <form onSubmit={simpan} noValidate>
          <div className="field">
            <label htmlFor="jn">Nama petugas</label>
            <input
              id="jn"
              type="text"
              value={nama}
              maxLength={40}
              onChange={(e) => setNama(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="jw">Nomor WhatsApp (format 628…)</label>
            <input
              id="jw"
              type="tel"
              inputMode="tel"
              value={wa}
              maxLength={20}
              onChange={(e) => setWa(e.target.value)}
            />
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="acts">
            <button type="button" className="btn plain" onClick={() => setEdit(null)}>
              Batal
            </button>
            <button type="submit" className="btn" disabled={pending}>
              Simpan
            </button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}
