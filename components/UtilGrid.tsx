"use client";
import { useState } from "react";
import { normalkanUtilitas, setStatusLog } from "@/app/actions";
import { Sheet } from "./Sheet";
import { Icon } from "./Icon";
import { ConfirmButton } from "./ConfirmButton";
import { useRun } from "./useRun";
import { UTIL, ago, statusUtilitas } from "@/lib/format";
import type { Peran, UtilRow } from "@/lib/types";

export function UtilGrid({ rows, peran }: { rows: UtilRow[]; peran: Peran }) {
  const [sel, setSel] = useState<UtilRow | null>(null);
  const { run, pending } = useRun();
  const ketua = peran === "ketua_rt";
  const u = sel ? UTIL[sel.kategori] : null;
  const selStatus = sel ? statusUtilitas(sel.normal, sel.status) : null;

  return (
    <>
      <div className="util">
        {rows.map((r) => {
          const m = UTIL[r.kategori];
          const [lbl, tone] = statusUtilitas(r.normal, r.status);
          return (
            <button
              key={r.kategori}
              type="button"
              className={`ubtn ${tone}`}
              aria-label={`${m.n}: ${lbl}`}
              onClick={() => setSel(r)}
            >
              <Icon n={m.i} />
              <span>{m.n}</span>
              <span className="st">{lbl}</span>
            </button>
          );
        })}
      </div>

      <Sheet open={!!sel} onClose={() => setSel(null)} title={u?.n ?? "Status Utilitas"}>
        {sel && selStatus && (
          <div className="stack" style={{ gap: 12 }}>
            <div>
              <span className={`pill ${selStatus[1]}`}>
                <span className="statusDot" />
                {selStatus[0]}
              </span>
            </div>
            {sel.normal ? (
              <p>Tidak ada gangguan yang dilaporkan. Jika ada masalah, laporkan lewat tab Lapor.</p>
            ) : (
              <div>
                <p>{sel.keterangan}</p>
                <p className="muted" style={{ marginTop: 6 }}>
                  Lokasi: {sel.lokasi_blok} · dilaporkan {sel.created_at ? ago(sel.created_at) : ""}
                </p>
              </div>
            )}
            {!sel.normal && !ketua && (
              <p className="tip">
                Ketua RT memverifikasi laporan gangguan dan mengembalikan status ke Normal setelah selesai.
              </p>
            )}
            <div className="acts" style={{ flexWrap: "wrap" }}>
              {!sel.normal && ketua && sel.status === "aktif" && sel.log_id && (
                <button
                  type="button"
                  className="btn"
                  disabled={pending}
                  onClick={() => run(() => setStatusLog(sel.log_id!, "ditangani"), () => setSel(null))}
                >
                  Konfirmasi Gangguan
                </button>
              )}
              {!sel.normal && ketua && (
                <ConfirmButton
                  className="okBtn"
                  label="Tandai Normal"
                  title={`Pulihkan ${u?.n}?`}
                  message="Status akan kembali Normal untuk seluruh warga."
                  okLabel="Ya, Normal"
                  onConfirm={() => run(() => normalkanUtilitas(sel.kategori), () => setSel(null))}
                />
              )}
              <button type="button" className="btn plain" onClick={() => setSel(null)}>
                Tutup
              </button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
