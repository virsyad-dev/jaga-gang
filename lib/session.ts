import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Resident } from "@/lib/types";

/** Ambil klien Supabase + akun yang sedang masuk. Belum masuk -> /login. */
export async function getCtx() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");
  const { data: me } = await sb.from("residents").select("*").eq("id", user.id).maybeSingle();
  if (!me) throw new Error("Profil warga belum terbentuk. Pastikan migrasi SQL (trigger handle_new_user) sudah dijalankan.");
  return { sb, user, me: me as Resident };
}
export const labelPeran = (p: Resident["peran"]) => (p === "ketua_rt" ? "Ketua RT" : p === "petugas" ? "Petugas Ronda" : "Warga");
