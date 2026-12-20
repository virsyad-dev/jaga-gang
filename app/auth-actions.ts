"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface FormState {
  pesan: string;
  ok?: boolean;
}

export async function masuk(_: FormState | null, f: FormData): Promise<FormState> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const password = String(f.get("password") ?? "");
  const consent = f.get("consent") === "on";

  if (!email || !password) return { pesan: "Isi email dan kata sandi." };
  if (!consent) return { pesan: "Centang persetujuan penggunaan data lingkungan terlebih dahulu." };

  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { pesan: "Email atau kata sandi salah. Hubungi Ketua RT bila akun Anda belum aktif." };
  redirect("/");
}

export async function keluar() {
  const sb = await createClient();
  await sb.auth.signOut();
  redirect("/login");
}
