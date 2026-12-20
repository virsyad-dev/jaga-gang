import { createClient } from "@supabase/supabase-js";

export function getAdminConfigStatus(): { ready: boolean; reason?: string } {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!url || url.includes("xxxxxxxx")) {
    return { ready: false, reason: "NEXT_PUBLIC_SUPABASE_URL belum diisi dengan benar di .env.local." };
  }
  if (!serviceKey || serviceKey === "eyJ..." || serviceKey.startsWith("YOUR_") || serviceKey.length < 20) {
    return {
      ready: false,
      reason:
        "SUPABASE_SERVICE_ROLE_KEY di .env.local masih kosong/placeholder (eyJ...). Isi dengan Secret Key (sb_secret_...) atau legacy service_role key dari Supabase > Project Settings > API Keys, lalu restart dev server.",
    };
  }
  if (serviceKey.startsWith("sb_publishable_")) {
    return {
      ready: false,
      reason:
        "SUPABASE_SERVICE_ROLE_KEY yang terpasang adalah Publishable/Anon key (sb_publishable_...). Ganti dengan Secret Key (sb_secret_...) atau legacy service_role key, lalu restart dev server.",
    };
  }
  return { ready: true };
}

/**
 * Klien Supabase khusus server (menggunakan SUPABASE_SERVICE_ROLE_KEY).
 * HANYA dipakai di Server Actions setelah memastikan pemanggil adalah Ketua RT.
 * JANGAN pernah di-import dari Client Component!
 */
export function createAdminClient() {
  const status = getAdminConfigStatus();
  if (!status.ready) return null;
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
    process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
