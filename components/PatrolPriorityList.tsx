"use client";
import Link from "next/link";
import { tandaiDicek } from "@/app/actions";
import { useRun } from "./useRun";
import { fmtJam, tglPendek } from "@/lib/format";
import type { Rumah } from "@/lib/types";

/** Daftar rumah kosong prioritas patroli di Dashboard Petugas. */
export function PatrolPriorityList({ rumah }: { rumah: Rumah[] }) {
  const { run, pending } = useRun();

  return (
    <section aria-label="Rumah Kosong Prioritas Patroli">
      <div className="row between" style={{ marginBottom: 8 }}>
        <div className="secLabel" style={{ marginBottom: 0, flex: 1 }}>
          Rumah Kosong Prioritas Patroli ({rumah.length})
        </div>
        <Link href="/titip-rumah" className="gold" style={{ fontSize: "0.78rem", fontWeight: 600, marginLeft: 8 }}>
          Lihat semua
        </Link>
      </div>
      {rumah.length === 0 ? (
        <div className="card">
          <p className="muted">Tidak ada rumah kosong yang dititipkan saat ini.</p>
        </div>
      ) : (
        <ul className="list">
          {rumah.map((r) => {
            const dicek = !!r.terakhir_dicek;
            return (
              <li key={r.id} className="item">
                <div className="row between" style={{ alignItems: "flex-start" }}>
                  <div>
                    <h3>Blok {r.blok_rumah} (Titip Rumah)</h3>
                    <p className="muted">
                      {tglPendek(r.tanggal_pergi)}–{tglPendek(r.tanggal_pulang)} •{" "}
                      {dicek ? `Terakhir dicek ${fmtJam(r.terakhir_dicek!)}` : "Belum dicek"}
                    </p>
                  </div>
                  <span className={`pill ${dicek ? "ok" : "warn"}`}>
                    {dicek ? "Sudah Cek" : "Prioritas"}
                  </span>
                </div>
                <div className="row" style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn sm plain"
                    disabled={pending}
                    onClick={() => run(() => tandaiDicek(r.id))}
                  >
                    Tandai sudah dicek
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
