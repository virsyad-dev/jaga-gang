"use client";
import { setStatusPos } from "@/app/actions";
import { useRun } from "./useRun";

export function PosToggle({ status }: { status: "Aman" | "Sedang Keliling" }) {
  const { run, pending } = useRun();
  return (
    <div style={{ marginTop: 12 }}>
      <div className="muted" style={{ marginBottom: 6 }}>Perbarui status pos malam ini</div>
      <div className="seg" role="radiogroup" aria-label="Status Petugas">
        {(["Aman", "Sedang Keliling"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            disabled={pending}
            onClick={() => run(() => setStatusPos(s))}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
