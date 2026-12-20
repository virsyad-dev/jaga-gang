"use client";
import { useState } from "react";
import { buatLaporan } from "@/app/actions";
import { Icon } from "./Icon";
import { useRun } from "./useRun";

type Kat = "" | "tamu" | "mencurigakan" | "utilitas";
type Sub = "listrik" | "air" | "jalan";

const KATS: { v: Exclude<Kat, "">; judul: string; ket: string; ic: string }[] = [
  {
    v: "tamu",
    judul: "Tamu Menginap 1x24 Jam",
    ket: "Lapor tamu menginap. Hanya terlihat petugas & Ketua RT.",
    ic: "users",
  },
  {
    v: "mencurigakan",
    judul: "Aktivitas Mencurigakan",
    ket: "Orang atau kendaraan yang janggal di sekitar gang.",
    ic: "eye",
  },
  {
    v: "utilitas",
    judul: "Gangguan Utilitas",
    ket: "Listrik, air, atau akses jalan. Mengubah status di Beranda.",
    ic: "wrench",
  },
];

const SUBS: [Sub, string][] = [
  ["listrik", "Listrik"],
  ["air", "Air"],
  ["jalan", "Akses Jalan"],
];

/** Formulir cepat 3 langkah: jenis -> lokasi -> keterangan. Tanpa unggah foto. */
export function LaporWizard({ defaultBlok }: { defaultBlok: string }) {
  const [step, setStep] = useState(1);
  const [kat, setKat] = useState<Kat>("");
  const [sub, setSub] = useState<Sub>("listrik");
  const [blok, setBlok] = useState(defaultBlok);
  const [ket, setKet] = useState("");
  const [durasi, setDurasi] = useState(1);
  const [err, setErr] = useState("");
  const { run, pending } = useRun();

  function lanjut() {
    setErr("");
    if (step === 1 && !kat) return setErr("Pilih salah satu jenis laporan dulu.");
    if (step === 2 && !blok.trim()) return setErr("Isi nomor rumah atau blok lokasi.");
    setStep(step + 1);
  }

  function kirim() {
    if (!ket.trim()) return setErr("Tulis keterangan singkat (satu atau dua kalimat).");
    run(
      () => buatLaporan({ kat: kat as Exclude<Kat, "">, sub, blok, ket, durasi }),
      () => {
        setStep(1);
        setKat("");
        setKet("");
        setDurasi(1);
        setErr("");
      }
    );
  }

  return (
    <section className="card" aria-label="Formulir laporan">
      <div className="row between">
        <h2 style={{ margin: 0 }}>Buat laporan</h2>
        <span className="muted">Langkah {step} dari 3</span>
      </div>
      <div className="steps" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <i key={i} className={i <= step ? "on" : ""} />
        ))}
      </div>

      {step === 1 && (
        <fieldset className="field">
          <legend style={{ marginBottom: 10 }}>Pilih kategori laporan</legend>
          {KATS.map((k) => {
            const active = kat === k.v;
            return (
              <button
                key={k.v}
                type="button"
                className={`catCard ${active ? "selected" : ""}`}
                onClick={() => {
                  setKat(k.v);
                  setErr("");
                }}
              >
                <div className="avatarGold">
                  <Icon n={k.ic} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>{k.judul}</b>
                  <small>{k.ket}</small>
                </div>
                <Icon n="chevronRight" />
              </button>
            );
          })}

          {kat === "utilitas" && (
            <div style={{ marginTop: 4 }}>
              <div className="muted" style={{ marginBottom: 6 }}>Jenis gangguan utilitas</div>
              <div className="subopts" role="radiogroup" aria-label="Jenis utilitas">
                {SUBS.map(([v, n]) => (
                  <label key={v} className="subopt">
                    <input
                      type="radio"
                      name="sub"
                      checked={sub === v}
                      onChange={() => setSub(v)}
                    />
                    <span>{n}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </fieldset>
      )}

      {step === 2 && (
        <div className="field">
          <label htmlFor="wb">Nomor rumah / blok lokasi</label>
          <input
            id="wb"
            type="text"
            value={blok}
            maxLength={30}
            placeholder="Contoh: C-05 atau Gang B"
            onChange={(e) => setBlok(e.target.value)}
          />
        </div>
      )}

      {step === 3 && (
        <>
          <div className="field">
            <label htmlFor="wk">Keterangan singkat</label>
            <textarea
              id="wk"
              value={ket}
              maxLength={300}
              onChange={(e) => setKet(e.target.value)}
              placeholder={
                kat === "tamu"
                  ? "Contoh: Saudara dari Bandung, menginap di rumah C-05."
                  : "Tulis singkat apa yang terjadi."
              }
            />
          </div>
          {kat === "tamu" && (
            <div className="field">
              <label htmlFor="wd">Lama menginap</label>
              <select id="wd" value={durasi} onChange={(e) => setDurasi(+e.target.value)}>
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} hari
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      )}

      {err && <p className="err" role="alert">{err}</p>}

      <div className="acts">
        {step > 1 && (
          <button
            type="button"
            className="btn plain"
            onClick={() => {
              setErr("");
              setStep(step - 1);
            }}
          >
            Kembali
          </button>
        )}
        {step < 3 ? (
          <button type="button" className="btn" onClick={lanjut}>
            Lanjut
          </button>
        ) : (
          <button type="button" className="btn" disabled={pending} onClick={kirim}>
            {pending ? "Mengirim..." : "Kirim laporan"}
          </button>
        )}
      </div>

      <p className="tip" style={{ marginTop: 12 }}>
        Untuk keadaan darurat yang membutuhkan bantuan segera, gunakan tombol <b>SOS</b> di Beranda.
      </p>
    </section>
  );
}
