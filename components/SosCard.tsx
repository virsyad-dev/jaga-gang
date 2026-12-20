"use client";
import { useEffect, useRef, useState } from "react";
import { kirimSOS } from "@/app/actions";
import { Sheet } from "./Sheet";
import { Icon } from "./Icon";
import { useRun } from "./useRun";
import { useToast } from "./Toast";
import { digits, fmtJam } from "@/lib/format";
import type { Hasil } from "@/lib/types";

export function SosCard({
  blok,
  petugas,
}: {
  blok?: string;
  petugas?: { nama: string; wa: string; status_pos: string } | null;
}) {
  const [hold, setHold] = useState(false);
  const [sisa, setSisa] = useState<number>(2.0);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [hasil, setHasil] = useState<(Hasil & { jam: string }) | null>(null);
  const [gagalState, setGagalState] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tick = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const startedAt = useRef<number>(0);
  const { run, pending } = useRun();
  const toast = useToast();

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      if (tick.current) clearInterval(tick.current);
    };
  }, []);

  function kirim() {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setGagalState("Perangkat sedang offline. Sinyal SOS tidak terkirim lewat aplikasi.");
      return;
    }
    setGagalState(null);
    run(
      kirimSOS,
      (r) => {
        setHasil({ ...r, jam: fmtJam(new Date().toISOString()) });
      }
    );
  }

  function kirimLangsung() {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setGagalState("Perangkat sedang offline. Sinyal SOS tidak terkirim lewat aplikasi.");
      return;
    }
    setGagalState(null);
    kirimSOS()
      .then((r) => {
        if (r.ok) {
          toast(r.pesan);
          setHasil({ ...r, jam: fmtJam(new Date().toISOString()) });
        } else {
          setGagalState(r.pesan);
        }
      })
      .catch(() => {
        setGagalState("Koneksi terputus saat mengirim SOS. Hubungi 112 atau telepon pos.");
      });
  }

  function mulai(e: React.PointerEvent) {
    e.preventDefault();
    if (timer.current) return;
    setHold(true);
    setSisa(2.0);
    startedAt.current = Date.now();
    navigator.vibrate?.(30);

    tick.current = setInterval(() => {
      const elapsed = (Date.now() - startedAt.current) / 1000;
      setSisa(Math.max(0, +(2 - elapsed).toFixed(1)));
    }, 100);

    timer.current = setTimeout(() => {
      timer.current = undefined;
      if (tick.current) {
        clearInterval(tick.current);
        tick.current = undefined;
      }
      setHold(false);
      setSisa(2.0);
      navigator.vibrate?.([60, 40, 60]);
      kirimLangsung();
    }, 2000);
  }

  function batal() {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    if (tick.current) {
      clearInterval(tick.current);
      tick.current = undefined;
    }
    setHold(false);
    setSisa(2.0);
    toast("Tahan tombol SOS sampai cincin penuh (2 detik)");
  }

  // Note: suppress unused var warning for run/pending while keeping accessible confirm path
  void run;

  return (
    <>
      <div className="sosRing">
        <button
          type="button"
          className={`sosBtn ${hold ? "hold" : ""}`}
          aria-label="SOS. Tahan 2 detik untuk memanggil bantuan."
          onPointerDown={mulai}
          onPointerUp={batal}
          onPointerLeave={batal}
          onPointerCancel={batal}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setKonfirmasi(true);
            }
          }}
        >
          <span className="sosLabel">SOS</span>
          <span className="sosSub">{hold ? `${sisa.toFixed(1)} dtk` : "Tahan 2 detik"}</span>
          <svg className="ring" viewBox="0 0 174 174" aria-hidden="true">
            <circle className="track" cx="87" cy="87" r="75" />
            <circle className="prog" cx="87" cy="87" r="75" />
          </svg>
        </button>
      </div>

      <p className="muted" style={{ textAlign: "center", maxWidth: 290 }}>
        {hold
          ? "Tahan... lepas untuk membatalkan sinyal darurat."
          : "Tekan dan tahan 2 detik untuk mengirim peringatan darurat ke petugas dan warga."}
      </p>

      <button
        type="button"
        className="btn plain sm full"
        disabled={pending}
        onClick={() => setKonfirmasi(true)}
      >
        Kirim SOS dengan konfirmasi (tanpa menahan)
      </button>

      {/* Konfirmasi alternatif */}
      <Sheet open={konfirmasi} onClose={() => setKonfirmasi(false)} title="Kirim SOS?">
        <p style={{ marginBottom: 14 }}>
          Peringatan darurat akan segera dicatat dan dikirim ke petugas jaga serta seluruh warga terverifikasi.
        </p>
        <div className="acts">
          <button type="button" className="btn plain" onClick={() => setKonfirmasi(false)}>
            Batal
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              setKonfirmasi(false);
              kirim();
            }}
          >
            Ya, kirim SOS
          </button>
        </div>
      </Sheet>

      {/* SOS Terkirim */}
      <Sheet open={!!hasil} onClose={() => setHasil(null)} title="SOS Terkirim">
        <div className="stack" style={{ gap: 14 }}>
          <div style={{ textAlign: "center" }}>
            <div className="sentIcon">
              <Icon n="check" />
            </div>
            <p style={{ fontWeight: 700, fontSize: "1.05rem", color: "#f6ead0" }}>
              SOS terkirim ke petugas
            </p>
            <p className="muted" style={{ marginTop: 4 }}>
              Lokasi: <b style={{ color: "#f6ead0" }}>{blok ? `Blok ${blok}` : "Rumah Anda"}</b> • Dikirim pukul {hasil?.jam} WIB
            </p>
          </div>

          <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="spinner" aria-hidden="true" />
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.875rem", color: "#f6ead0" }}>
                Menunggu respons petugas jaga...
              </div>
              <div className="muted">
                {petugas
                  ? `${petugas.nama} (${petugas.status_pos}) telah menerima notifikasi.`
                  : "Notifikasi telah diteruskan ke layar petugas dan warga."}
              </div>
            </div>
          </div>

          <div className="stack" style={{ gap: 8 }}>
            {hasil?.waUrl && (
              <a className="btn full" href={hasil.waUrl} target="_blank" rel="noopener noreferrer">
                <Icon n="chat" />
                Kirim WhatsApp
              </a>
            )}
            {petugas?.wa && (
              <a className="btn plain full" href={`tel:+${digits(petugas.wa)}`}>
                <Icon n="phone" />
                Telepon Pos ({petugas.nama})
              </a>
            )}
            <a className="btn danger full" href="tel:112">
              <Icon n="alert" />
              Hubungi 112
            </a>
            <button type="button" className="btn plain full" onClick={() => setHasil(null)}>
              Tutup
            </button>
          </div>
        </div>
      </Sheet>

      {/* SOS Gagal / Offline */}
      <Sheet open={!!gagalState} onClose={() => setGagalState(null)} title="SOS Gagal Terkirim">
        <div className="stack" style={{ gap: 14 }}>
          <div style={{ textAlign: "center" }}>
            <div className="failIcon">
              <Icon n="alert" />
            </div>
            <p style={{ fontWeight: 700, fontSize: "1rem", color: "#ffd4d4" }}>
              Sinyal belum terkirim lewat aplikasi
            </p>
            <p className="muted" style={{ marginTop: 4 }}>{gagalState}</p>
          </div>

          <div className="stack" style={{ gap: 8 }}>
            <a className="btn danger full" href="tel:112">
              <Icon n="phone" />
              Hubungi 112 Sekarang
            </a>
            {petugas?.wa && (
              <a className="btn plain full" href={`tel:+${digits(petugas.wa)}`}>
                <Icon n="phone" />
                Telepon Pos ({petugas.nama})
              </a>
            )}
            <button type="button" className="btn full" onClick={kirimLangsung}>
              <Icon n="refresh" />
              Coba Lagi
            </button>
          </div>
        </div>
      </Sheet>
    </>
  );
}
