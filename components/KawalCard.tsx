"use client";
import { useState } from "react";
import { batalKawal, mintaKawal } from "@/app/actions";
import { Sheet } from "./Sheet";
import { Icon } from "./Icon";
import { ConfirmButton } from "./ConfirmButton";
import { useRun } from "./useRun";
import { useToast } from "./Toast";
import { ago, fmtJam, waLink } from "@/lib/format";
import type { EnvLog } from "@/lib/types";

export function KawalCard({
  aktif,
  defaultBlok,
  petugas,
}: {
  aktif: EnvLog | null;
  defaultBlok: string;
  petugas: { nama: string; wa: string } | null;
}) {
  const [open, setOpen] = useState(false);
  const [menit, setMenit] = useState(10);
  const [blok, setBlok] = useState(defaultBlok);
  const [err, setErr] = useState("");
  const [waAfter, setWaAfter] = useState<string | null>(null);
  const { run, pending } = useRun();
  const toast = useToast();

  const step = !aktif ? -1 : aktif.status === "aktif" ? 0 : aktif.status === "ditangani" ? 1 : 2;

  function buka() {
    if (aktif && aktif.status !== "selesai") {
      toast("Kamu masih punya permintaan kawal yang aktif");
      return;
    }
    setErr("");
    setOpen(true);
  }

  function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (!blok.trim()) {
      setErr("Isi blok atau nomor rumah tujuan.");
      return;
    }
    run(
      () => mintaKawal(menit, blok),
      (r) => {
        setOpen(false);
        if (r.waUrl) setWaAfter(r.waUrl);
      }
    );
  }

  const steps = [
    {
      title: "Menunggu Petugas",
      desc: aktif ? `Permintaan diterima pukul ${fmtJam(aktif.created_at)} WIB` : "",
    },
    {
      title: "Petugas Menuju Gerbang",
      desc: petugas
        ? `${petugas.nama} sedang menuju Pos Gerbang Utama`
        : "Petugas shift menuju Pos Gerbang Utama",
    },
    {
      title: "Selesai",
      desc: aktif ? `Pengawalan tiba di Blok ${aktif.lokasi_blok}` : "Pengawalan selesai",
    },
  ];

  return (
    <>
      <button type="button" className="btn full" onClick={buka}>
        <Icon n="shield" />
        Minta Kawal dari Gerbang
      </button>

      {aktif && (
        <div
          className="card accent"
          style={{ width: "100%", textAlign: "left" }}
          aria-label="Status pengawalan"
        >
          <div className="row between" style={{ marginBottom: 8 }}>
            <div>
              <h3 style={{ color: "#f3e3bf" }}>Status Pengawalan</h3>
              <p className="muted">
                Tujuan: Blok {aktif.lokasi_blok} · ±{aktif.menit_tiba} menit · {ago(aktif.created_at)}
              </p>
            </div>
            {petugas && <span className="roleTag">{petugas.nama}</span>}
          </div>

          {aktif.dibatalkan ? (
            <p className="muted">Permintaan kawal telah dibatalkan.</p>
          ) : (
            <div className="vStepList">
              {steps.map((s, i) => {
                const state =
                  i < step || (step === 2 && i === 2)
                    ? "done"
                    : i === step
                      ? "now"
                      : "upcoming";
                return (
                  <div key={s.title} className={`vStep ${state}`}>
                    <div className="vTrack">
                      <div className={`vDot ${state}`}>
                        {state === "done" ? "✓" : i + 1}
                      </div>
                      {i < steps.length - 1 && (
                        <div className={`vLine ${i < step ? "done" : ""}`} />
                      )}
                    </div>
                    <div className="vBody">
                      <div className="vTitle">{s.title}</div>
                      <div className="vDesc">{s.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {aktif.status !== "selesai" && (
            <div className="row" style={{ marginTop: 10 }}>
              {petugas && (
                <a
                  className="btn plain sm"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={waLink(
                    petugas.wa,
                    `Halo ${petugas.nama}, mohon kawal dari gerbang ke Blok ${aktif.lokasi_blok}, tiba sekitar ${aktif.menit_tiba} menit lagi.`
                  )}
                >
                  <Icon n="chat" />
                  Kabari WA
                </a>
              )}
              <ConfirmButton
                className="plain sm"
                label="Batalkan"
                title="Batalkan permintaan?"
                message="Petugas tidak akan lagi menuju gerbang untuk menjemputmu."
                okLabel="Ya, batalkan"
                danger
                onConfirm={() => run(() => batalKawal(aktif.id))}
              />
            </div>
          )}
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Minta Kawal dari Gerbang"
        subtitle="Petugas akan menjemput di Pos Gerbang Utama"
      >
        <form onSubmit={kirim} noValidate>
          <div className="field">
            <label id="lbl-mnt">Perkiraan Tiba di Gerbang</label>
            <div className="mins" role="radiogroup" aria-labelledby="lbl-mnt">
              {[5, 10, 15].map((n) => (
                <label key={n}>
                  <input
                    type="radio"
                    name="mnt"
                    value={n}
                    checked={menit === n}
                    onChange={() => setMenit(n)}
                  />
                  <span>{n} menit</span>
                </label>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="kb">Blok Tujuan</label>
            <input
              id="kb"
              type="text"
              value={blok}
              maxLength={20}
              placeholder="Contoh: C-05"
              autoComplete="off"
              onChange={(e) => setBlok(e.target.value)}
            />
            <span className="muted">Otomatis diisi sesuai alamat rumah Anda.</span>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="acts">
            <button type="button" className="btn plain" onClick={() => setOpen(false)}>
              Batal
            </button>
            <button type="submit" className="btn" disabled={pending}>
              {pending ? "Mengirim..." : "Kirim Permintaan"}
            </button>
          </div>
        </form>
      </Sheet>

      <Sheet
        open={!!waAfter}
        onClose={() => setWaAfter(null)}
        title="Permintaan Tercatat"
        subtitle="Kirim pesan otomatis ke WhatsApp petugas agar cepat terbaca."
      >
        <div className="stack" style={{ gap: 10 }}>
          {waAfter && (
            <a
              className="btn full"
              href={waAfter}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setWaAfter(null)}
            >
              <Icon n="chat" />
              Buka WhatsApp Petugas
            </a>
          )}
          <button type="button" className="btn plain full" onClick={() => setWaAfter(null)}>
            Nanti saja
          </button>
        </div>
      </Sheet>
    </>
  );
}
