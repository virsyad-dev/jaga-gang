"use client";
import { setStatusLog, normalkanUtilitas } from "@/app/actions";
import { ConfirmButton } from "./ConfirmButton";
import { useRun } from "./useRun";
import { ago, judulLog, labelStatus } from "@/lib/format";
import type { EnvLog, Peran } from "@/lib/types";

export function Pill({ log }: { log: EnvLog }) {
  const [t, c] = labelStatus(log);
  return <span className={`pill ${c}`}>{t}</span>;
}

/** Kartu laporan dengan tombol tindakan sesuai peran. */
export function LogCard({ log, peran, meId }: { log: EnvLog; peran: Peran; meId: string }) {
  const { run, pending } = useRun();
  const staff = peran !== "warga";
  const util = log.kategori.startsWith("utilitas");
  return (
    <section className="card accent">
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <h3>{judulLog(log)}</h3>
        <Pill log={log} />
      </div>
      <p style={{ margin: "6px 0", color: "#dce2ee", fontSize: "0.875rem" }}>{log.keterangan}</p>
      <div className="muted">
        {log.pelapor_nama} ({log.pelapor_blok}) · {ago(log.created_at)}
        {log.durasi_hari ? ` · menginap ${log.durasi_hari} hari` : ""}
        {log.privat && (staff || log.pelapor_id === meId) ? " · privat" : ""}
      </div>
      {util && staff && peran !== "ketua_rt" && log.status !== "selesai" && (
        <p className="tip" style={{ marginTop: 8 }}>
          Konfirmasi gangguan &amp; pemulihan ke Normal ditetapkan oleh Ketua RT.
        </p>
      )}
      {staff && log.status !== "selesai" && (
        <div className="row" style={{ marginTop: 10 }}>
          {log.status === "aktif" && (peran === "ketua_rt" || !util) && (
            <button
              type="button"
              className="btn sm"
              disabled={pending}
              onClick={() => run(() => setStatusLog(log.id, "ditangani"))}
            >
              {util ? "Konfirmasi Gangguan" : "Tangani"}
            </button>
          )}
          {!util && (
            <button
              type="button"
              className="btn plain sm"
              disabled={pending}
              onClick={() => run(() => setStatusLog(log.id, "selesai"))}
            >
              Selesai
            </button>
          )}
          {util && peran === "ketua_rt" && (
            <ConfirmButton
              className="okBtn sm"
              label="Tandai Normal"
              title="Pulihkan utilitas?"
              message="Status di Beranda akan kembali Normal untuk semua warga."
              okLabel="Ya, Normal"
              onConfirm={() => run(() => normalkanUtilitas(log.kategori))}
            />
          )}
        </div>
      )}
    </section>
  );
}
