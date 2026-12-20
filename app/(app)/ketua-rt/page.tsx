import { redirect } from "next/navigation";
import { getCtx } from "@/lib/session";
import { getAdminConfigStatus } from "@/lib/supabase/admin";
import { PanelKetuaRT } from "@/components/PanelKetuaRT";
import { HARI } from "@/lib/format";
import type { EnvLog, Jadwal, Resident, Rumah } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function KetuaRTPage() {
  const { sb, me } = await getCtx();
  // Hanya Ketua RT yang boleh membuka dashboard ini.
  if (me.peran !== "ketua_rt") redirect("/");

  const adminStatus = getAdminConfigStatus();
  const adminReady = adminStatus.ready;

  const [utilRes, otherRes, resRes, jRes, rhRes] = await Promise.all([
    sb
      .from("environment_logs")
      .select("*")
      .in("kategori", ["utilitas_listrik", "utilitas_air", "utilitas_jalan"])
      .neq("status", "selesai")
      .order("created_at", { ascending: false }),
    sb
      .from("environment_logs")
      .select("*")
      .in("kategori", ["tamu", "mencurigakan"])
      .neq("status", "selesai")
      .order("created_at", { ascending: false })
      .limit(20),
    sb.from("residents").select("*").order("created_at", { ascending: false }),
    sb.from("patrol_schedules").select("*"),
    sb.from("vacant_houses").select("*").eq("status", "aktif"),
  ]);

  const jadwal = ((jRes.data ?? []) as Jadwal[]).sort(
    (a, b) => HARI.indexOf(a.hari) - HARI.indexOf(b.hari)
  );
  const rumahList = (rhRes.data ?? []) as Rumah[];

  return (
    <PanelKetuaRT
      meId={me.id}
      adminReady={adminReady}
      adminReason={adminStatus.reason}
      utilLogs={(utilRes.data ?? []) as EnvLog[]}
      otherLogs={(otherRes.data ?? []) as EnvLog[]}
      residents={(resRes.data ?? []) as Resident[]}
      jadwal={jadwal}
      rumahAktifCount={rumahList.length}
      rumahList={rumahList}
    />
  );
}
