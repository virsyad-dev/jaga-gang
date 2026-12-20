"use client";
import { sudahPulang, tandaiDicek } from "@/app/actions";
import { ConfirmButton } from "./ConfirmButton";
import { Icon } from "./Icon";
import { useRun } from "./useRun";
import { digits, fmtJam, tgl } from "@/lib/format";
import type { Peran, Rumah } from "@/lib/types";

export function RumahItem({ r, peran, meId }: { r: Rumah; peran: Peran; meId: string }) {
  const { run, pending } = useRun();
  const mine = r.resident_id === meId;
  const staff = peran !== "warga";
  const on = r.status === "aktif";

  return (
    <section className="card accent">
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <div className="row" style={{ alignItems: "flex-start", gap: 10 }}>
          <div className="avatarGold">
            <Icon n={on ? "lock" : "homeCheck"} />
          </div>
          <div>
            <h3>
              Blok {r.blok_rumah}
              {mine ? " (rumahmu)" : r.pemilik ? ` · ${r.pemilik.nama}` : ""}
            </h3>
            <p className="muted" style={{ marginTop: 2 }}>
              Pergi {tgl(r.tanggal_pergi)} · Pulang {tgl(r.tanggal_pulang)}
            </p>
          </div>
        </div>
        <span className={`pill ${on ? "warn" : "ok"}`}>{on ? "Kosong" : "Sudah pulang"}</span>
      </div>

      {r.catatan && (
        <p style={{ marginTop: 8, fontSize: "0.84rem", color: "#d8deeb" }}>
          Catatan: {r.catatan}
        </p>
      )}
      <p className="muted" style={{ marginTop: 4 }}>
        Kontak darurat: {r.kontak_darurat}
      </p>
      {r.terakhir_dicek && (
        <p className="ok" style={{ marginTop: 4, fontSize: "0.78rem", fontWeight: 600 }}>
          ✓ Dicek {fmtJam(r.terakhir_dicek)} WIB oleh {r.dicek_nama}
        </p>
      )}

      {on && (
        <div className="row" style={{ marginTop: 10 }}>
          {staff && (
            <a className="btn plain sm" href={`tel:${digits(r.kontak_darurat)}`}>
              <Icon n="phone" />
              Hubungi
            </a>
          )}
          {staff && (
            <button
              type="button"
              className="btn sm"
              disabled={pending}
              onClick={() => run(() => tandaiDicek(r.id))}
            >
              Sudah dicek
            </button>
          )}
          {mine && (
            <ConfirmButton
              className="sm"
              label="Saya Sudah Pulang"
              title="Sudah pulang?"
              okLabel="Ya, saya sudah pulang"
              message={`Rumah Blok ${r.blok_rumah} tidak lagi ditandai kosong dan hilang dari daftar patroli.`}
              onConfirm={() => run(() => sudahPulang(r.id))}
            />
          )}
        </div>
      )}
    </section>
  );
}
