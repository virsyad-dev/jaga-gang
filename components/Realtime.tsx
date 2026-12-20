"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Memuat ulang data halaman saat ada perubahan log / jadwal dari warga lain (RLS tetap berlaku). */
export function Realtime() {
  const router = useRouter();
  useEffect(() => {
    const sb = createClient();
    let t: ReturnType<typeof setTimeout> | undefined;
    const segarkan = () => { clearTimeout(t); t = setTimeout(() => router.refresh(), 400); };
    const ch = sb.channel("jagagang-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "environment_logs" }, segarkan)
      .on("postgres_changes", { event: "*", schema: "public", table: "patrol_schedules" }, segarkan)
      .subscribe();
    return () => { clearTimeout(t); sb.removeChannel(ch); };
  }, [router]);
  return null;
}
