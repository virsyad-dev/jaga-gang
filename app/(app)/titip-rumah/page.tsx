import { getCtx } from "@/lib/session";
import { RumahForm } from "@/components/RumahForm";
import { RumahItem } from "@/components/RumahItem";
import { Icon } from "@/components/Icon";
import type { Rumah } from "@/lib/types";

export default async function TitipRumah() {
  const { sb, me, user } = await getCtx();
  const staff = me.peran !== "warga";
  // RLS: warga hanya menerima baris miliknya; petugas & Ketua RT menerima semua.
  const { data } = await sb
    .from("vacant_houses")
    .select("*, pemilik:residents(nama)")
    .order("tanggal_pulang", { ascending: true });
  const semua = (data ?? []) as unknown as Rumah[];
  const aktif = semua.filter((r) => r.status === "aktif");
  const selesai = semua.filter((r) => r.status !== "aktif");

  return (
    <>
      <div className="notice">
        <Icon n="lock" />
        <div>
          <b>Privasi terbatas. </b>Data rumah kosong hanya terlihat oleh pemilik rumah, petugas ronda, dan Ketua RT. Warga lain tidak bisa melihatnya.
        </div>
      </div>

      <section className="card">
        <h2>Titip pantau rumah</h2>
        <p className="muted">
          {staff
            ? "Daftar rumah kosong aktif untuk diprioritaskan saat patroli."
            : "Mau mudik atau bepergian? Titipkan rumahmu agar jadi prioritas patroli."}
        </p>
        {!staff && <RumahForm defaultBlok={me.blok_rumah} />}
      </section>

      <div>
        <div className="secLabel">
          {staff ? "Rumah kosong aktif" : "Titipan saya"} ({aktif.length})
        </div>
        <div className="stack" style={{ gap: 10 }}>
          {aktif.length ? (
            aktif.map((r) => <RumahItem key={r.id} r={r} peran={me.peran} meId={user.id} />)
          ) : (
            <p className="empty">
              {staff ? "Tidak ada rumah kosong saat ini." : "Belum ada rumah yang dititipkan."}
            </p>
          )}
        </div>
      </div>

      {selesai.length > 0 && (
        <div>
          <div className="secLabel">Riwayat ({selesai.length})</div>
          <div className="stack" style={{ gap: 10 }}>
            {selesai.map((r) => (
              <RumahItem key={r.id} r={r} peran={me.peran} meId={user.id} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
