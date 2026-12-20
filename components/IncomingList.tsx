"use client";
import { setStatusLog } from "@/app/actions";
import { useRun } from "./useRun";
import { Pill } from "./LogCard";
import { fmtJam } from "@/lib/format";
import type { EnvLog } from "@/lib/types";

/** Daftar SOS & permintaan kawal yang perlu ditangani (khusus petugas / Ketua RT). */
export function IncomingList({ logs }: { logs: EnvLog[] }) {
  const { run, pending } = useRun();
  const sosList = logs.filter((l) => l.kategori === "sos");
  const kawalList = logs.filter((l) => l.kategori === "kawal_malam");

  return (
    <div className="stack" style={{ gap: 12 }}>
      {sosList.length > 0 && (
        <section aria-label="Peringatan SOS mendesak" className="stack" style={{ gap: 10 }}>
          {sosList.map((l) => (
            <div key={l.id} className="card dangerCard">
              <div className="row between" style={{ alignItems: "flex-start" }}>
                <div>
                  <span
                    className="pill"
                    style={{
                      background: "#c93b3b",
                      color: "#fff",
                      borderColor: "#f29a9a",
                      marginBottom: 6,
                    }}
                  >
                    DARURAT SOS
                  </span>
                  <h3 style={{ fontSize: "1.05rem", color: "#fff" }}>{l.pelapor_nama}</h3>
                  <p style={{ color: "#ffd5d5", fontSize: "0.84rem", marginTop: 2 }}>
                    Blok {l.pelapor_blok} • Membutuhkan bantuan segera
                  </p>
                </div>
                <span className="muted" style={{ color: "#ffb8b8", fontWeight: 700, whiteSpace: "nowrap" }}>
                  {fmtJam(l.created_at)} WIB
                </span>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                {l.status === "aktif" ? (
                  <button
                    type="button"
                    className="btn danger"
                    disabled={pending}
                    onClick={() => run(() => setStatusLog(l.id, "ditangani"))}
                  >
                    Terima &amp; Tangani
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn okBtn"
                    disabled={pending}
                    onClick={() => run(() => setStatusLog(l.id, "selesai"))}
                  >
                    Tandai Selesai
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {kawalList.length > 0 && (
        <section aria-label="Permintaan pengawalan">
          <div className="secLabel">Permintaan Pengawalan ({kawalList.length})</div>
          <ul className="list">
            {kawalList.map((l) => (
              <li key={l.id} className="item">
                <div className="row between" style={{ alignItems: "flex-start" }}>
                  <div>
                    <h3>{l.pelapor_nama} • Blok {l.lokasi_blok}</h3>
                    <p className="muted">
                      Perkiraan tiba di gerbang: ±{l.menit_tiba} menit • {fmtJam(l.created_at)} WIB
                    </p>
                  </div>
                  <Pill log={l} />
                </div>
                <div className="grid2" style={{ marginTop: 10 }}>
                  {l.status === "aktif" ? (
                    <button
                      type="button"
                      className="btn sm"
                      disabled={pending}
                      onClick={() => run(() => setStatusLog(l.id, "ditangani"))}
                    >
                      Terima
                    </button>
                  ) : (
                    <button type="button" className="btn plain sm" disabled>
                      Menuju Gerbang
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn plain sm"
                    disabled={pending}
                    onClick={() => run(() => setStatusLog(l.id, "selesai"))}
                  >
                    Selesai
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
