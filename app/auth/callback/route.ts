import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Tujuan tautan konfirmasi email Supabase
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code) {
    const sb = await createClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/", url.origin));
  }
  return NextResponse.redirect(new URL("/login?e=konfirmasi", url.origin));
}
