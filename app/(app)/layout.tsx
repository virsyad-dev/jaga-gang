import { getCtx } from "@/lib/session";
import { Hero } from "@/components/Hero";
import { BottomNav } from "@/components/BottomNav";
import { SosBanner } from "@/components/SosBanner";
import { Realtime } from "@/components/Realtime";
import type { EnvLog } from "@/lib/types";

export const dynamic = "force-dynamic";

const RT_LABEL = process.env.NEXT_PUBLIC_RT_LABEL ?? "RT 04 / RW 02";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { sb, me } = await getCtx();
  const staff = me.peran !== "warga";
  const dua = new Date(Date.now() - 2 * 3600 * 1000).toISOString();

  const [{ data: sos }, { count }, { data: utilRows }] = await Promise.all([
    sb
      .from("environment_logs")
      .select("*")
      .eq("kategori", "sos")
      .neq("status", "selesai")
      .gte("created_at", dua)
      .order("created_at", { ascending: false })
      .limit(1),
    staff
      ? sb
          .from("environment_logs")
          .select("id", { count: "exact", head: true })
          .in("kategori", ["tamu", "mencurigakan", "utilitas_listrik", "utilitas_air", "utilitas_jalan"])
          .eq("status", "aktif")
      : Promise.resolve({ count: 0 }),
    sb.from("utility_status").select("normal"),
  ]);

  const aktif = (sos?.[0] ?? null) as EnvLog | null;
  const adaGangguan = (utilRows ?? []).some((u: { normal: boolean }) => !u.normal);
  const subText =
    me.peran === "ketua_rt"
      ? `${RT_LABEL} • Ketua RT`
      : me.peran === "petugas"
        ? `${me.nama} • Petugas Ronda`
        : `${RT_LABEL} • ${aktif ? "Status Siaga SOS" : adaGangguan ? "Ada Laporan Utilitas" : "Lingkungan Aman"}`;

  return (
    <>
      <div className="shell">
        <Hero nama={me.nama} blok={me.blok_rumah} peran={me.peran} subText={subText} />
        {!me.terverifikasi && me.peran === "warga" && (
          <div className="notice">
            <div>
              <b>Menunggu verifikasi. </b>Ketua RT belum memverifikasi akunmu, jadi fitur lapor dan titip rumah belum aktif. Tombol SOS tetap bisa dipakai.
            </div>
          </div>
        )}
        {aktif && <SosBanner sos={aktif} meId={me.id} staff={staff} />}
        <main id="view" className="stack" tabIndex={-1}>
          {children}
        </main>
      </div>
      <BottomNav badge={count ?? 0} />
      <Realtime />
    </>
  );
}
