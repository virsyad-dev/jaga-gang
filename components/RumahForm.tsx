"use client";
import { useState } from "react";
import { titipRumah } from "@/app/actions";
import { Sheet } from "./Sheet";
import { Icon } from "./Icon";
import { useRun } from "./useRun";
import { digits } from "@/lib/format";

const hariIni = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
const tambah = (n: number) =>
  new Date(Date.now() + n * 864e5).toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

export function RumahForm({ defaultBlok }: { defaultBlok: string }) {
  const [open, setOpen] = useState(false);
  const [blok, setBlok] = useState(defaultBlok);
  const [pergi, setPergi] = useState(hariIni());
  const [pulang, setPulang] = useState(tambah(7));
  const [kontak, setKontak] = useState("");
  const [catatan, setCatatan] = useState("");
  const [err, setErr] = useState("");
  const { run, pending } = useRun();

  function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (!blok.trim()) return setErr("Isi blok rumah.");
    if (!pergi || !pulang) return setErr("Isi tanggal pergi dan tanggal pulang.");
    if (pulang < pergi) return setErr("Tanggal pulang tidak boleh sebelum tanggal pergi.");
    if (digits(kontak).length < 8) return setErr("Isi kontak darurat keluarga (minimal 8 angka).");
    setErr("");
    run(
      () => titipRumah({ blok, pergi, pulang, kontak, catatan }),
      () => {
        setOpen(false);
        setKontak("");
        setCatatan("");
      }
    );
  }

  return (
    <>
      <button
        type="button"
        className="btn full"
        style={{ marginTop: 12 }}
        onClick={() => {
          setErr("");
          setOpen(true);
        }}
      >
        <Icon n="lock" />
        Titip Rumah Baru
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Titip Rumah Kosong"
        subtitle="Hanya terlihat oleh Anda, petugas ronda, dan Ketua RT."
      >
        <form onSubmit={simpan} noValidate>
          <div className="field">
            <label htmlFor="rb">Blok / nomor rumah</label>
            <input
              id="rb"
              type="text"
              value={blok}
              maxLength={20}
              onChange={(e) => setBlok(e.target.value)}
            />
          </div>
          <div className="grid2">
            <div className="field">
              <label htmlFor="rp">Tanggal pergi</label>
              <input
                id="rp"
                type="date"
                value={pergi}
                min={hariIni()}
                onChange={(e) => {
                  setPergi(e.target.value);
                  if (pulang < e.target.value) setPulang(e.target.value);
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="rl">Tanggal pulang</label>
              <input
                id="rl"
                type="date"
                value={pulang}
                min={pergi}
                onChange={(e) => setPulang(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="rk">Kontak darurat keluarga</label>
            <input
              id="rk"
              type="tel"
              inputMode="tel"
              value={kontak}
              maxLength={20}
              placeholder="Contoh: 0812 0000 1111"
              onChange={(e) => setKontak(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="rc">Catatan keamanan rumah</label>
            <textarea
              id="rc"
              value={catatan}
              maxLength={250}
              placeholder="Contoh: Kunci cadangan ada di tetangga. Lampu teras otomatis."
              onChange={(e) => setCatatan(e.target.value)}
            />
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="acts">
            <button type="button" className="btn plain" onClick={() => setOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan Titipan"}
            </button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
