import { createClient } from "@supabase/supabase-js";

/**
 * Klien Supabase khusus server (menggunakan SUPABASE_SERVICE_ROLE_KEY).
 * HANYA dipakai di Server Actions setelah memastikan pemanggil adalah Ketua RT.
 * JANGAN pernah di-import dari Client Component!
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
