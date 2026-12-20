import { getCtx } from "@/lib/session";
import { LaporWizard } from "@/components/LaporWizard";
import { LogCard } from "@/components/LogCard";
import type { EnvLog } from "@/lib/types";

export default async function LaporPage() {
  const { sb, me, user } = await getCtx();
  const { data } = await sb
    .from("environment_logs")
    .select("*")
    .in("kategori", ["tamu", "mencurigakan", "utilitas_listrik", "utilitas_air", "utilitas_jalan"])
    .order("created_at", { ascending: false })
    .limit(12);
  const logs = (data ?? []) as EnvLog[];

  return (
    <>
      <LaporWizard defaultBlok={me.peran === "warga" ? me.blok_rumah : ""} />
      <div>
        <div className="secLabel">
          {me.peran === "warga" ? "Laporan terbaru" : "Laporan masuk"} ({logs.length})
        </div>
        <div className="stack" style={{ gap: 10 }}>
          {logs.length ? (
            logs.map((l) => <LogCard key={l.id} log={l} peran={me.peran} meId={user.id} />)
          ) : (
            <p className="empty">Belum ada laporan.</p>
          )}
        </div>
      </div>
    </>
  );
}
