import { getCtx } from "@/lib/session";
import { JadwalLog } from "@/components/JadwalLog";
import { HARI, hariMalamIni } from "@/lib/format";
import type { EnvLog, Jadwal, Resident } from "@/lib/types";

export default async function JadwalPage() {
  const { sb, me } = await getCtx();
  const ketua = me.peran === "ketua_rt";
  const [j, l, w] = await Promise.all([
    sb.from("patrol_schedules").select("*"),
    sb.from("environment_logs").select("*").order("created_at", { ascending: false }).limit(40),
    ketua ? sb.from("residents").select("*").eq("terverifikasi", false).eq("peran", "warga") : Promise.resolve({ data: [] as Resident[] }),
  ]);
  const jadwal = ((j.data ?? []) as Jadwal[]).sort((a, b) => HARI.indexOf(a.hari) - HARI.indexOf(b.hari));
  return <JadwalLog jadwal={jadwal} logs={(l.data ?? []) as EnvLog[]} peran={me.peran} hariIni={hariMalamIni()} belumVerifikasi={(w.data ?? []) as Resident[]} namaSaya={me.nama} />;
}
