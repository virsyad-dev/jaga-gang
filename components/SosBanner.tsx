"use client";
import { useState } from "react";
import { setStatusLog } from "@/app/actions";
import { Sheet } from "./Sheet";
import { Icon } from "./Icon";
import { useRun } from "./useRun";
import { ago } from "@/lib/format";
import type { EnvLog } from "@/lib/types";

export function SosBanner({ sos, meId, staff }: { sos: EnvLog; meId: string; staff: boolean }) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useRun();
  const mine = sos.pelapor_id === meId;
  const aksi = (st: "ditangani" | "selesai") =>
    run(() => setStatusLog(sos.id, st), () => setOpen(false));

  return (
    <>
      <button type="button" className="banner" onClick={() => setOpen(true)}>
        <Icon n="alert" />
        <span style={{ flex: 1 }}>
          DARURAT: {mine ? "kamu" : sos.pelapor_nama} minta bantuan · {ago(sos.created_at)}. Ketuk.
        </span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Darurat SOS">
        <p style={{ fontWeight: 700, fontSize: "1.05rem", color: "#f6ead0" }}>
          {mine
            ? "Kamu meminta bantuan"
            : `${sos.pelapor_nama} (${sos.pelapor_blok}) meminta bantuan`}
        </p>
        <p className="muted" style={{ margin: "4px 0 14px" }}>
          {ago(sos.created_at)} · Lokasi: Blok {sos.pelapor_blok} · status:{" "}
          {sos.status === "aktif" ? "menunggu respons" : "sedang ditangani"}
        </p>
        <div className="stack" style={{ gap: 10 }}>
          {mine && (
            <button type="button" className="btn full" disabled={pending} onClick={() => aksi("selesai")}>
              Saya sudah aman, tutup SOS
            </button>
          )}
          {!mine && staff && sos.status === "aktif" && (
            <button type="button" className="btn danger full" disabled={pending} onClick={() => aksi("ditangani")}>
              Saya tangani sekarang
            </button>
          )}
          {!mine && staff && sos.status === "ditangani" && (
            <button type="button" className="btn okBtn full" disabled={pending} onClick={() => aksi("selesai")}>
              Tandai selesai
            </button>
          )}
          <a className="btn plain full" href="tel:112">
            <Icon n="phone" />
            Telepon 112
          </a>
          <button type="button" className="btn plain full" onClick={() => setOpen(false)}>
            Tutup
          </button>
        </div>
      </Sheet>
    </>
  );
}
