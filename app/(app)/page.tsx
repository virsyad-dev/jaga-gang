import Link from "next/link";
import { getCtx } from "@/lib/session";
import { UtilGrid } from "@/components/UtilGrid";
import { IncomingList } from "@/components/IncomingList";
import { PosToggle } from "@/components/PosToggle";
import { SosCard } from "@/components/SosCard";
import { KawalCard } from "@/components/KawalCard";
import { PatrolPriorityList } from "@/components/PatrolPriorityList";
import { Icon } from "@/components/Icon";
import { ago, fmtJam, hariMalamIni, waLink, digits } from "@/lib/format";
import type { EnvLog, Jadwal, Rumah, UtilRow } from "@/lib/types";

export default async function Beranda() {
  const { sb, me, user } = await getCtx();
  const staff = me.peran !== "warga";
  const ketua = me.peran === "ketua_rt";
  const hari = hariMalamIni();
  const tigaJam = new Date(Date.now() - 3 * 3600 * 1000).toISOString();

  const [j, u, inc, kw, rh, pendingVerif, pendingUtil, activeIssues] = await Promise.all([
    sb.from("patrol_schedules").select("*").eq("hari", hari).maybeSingle(),
    sb.from("utility_status").select("*"),
    staff
      ? sb
          .from("environment_logs")
          .select("*")
          .in("kategori", ["sos", "kawal_malam"])
          .neq("status", "selesai")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as EnvLog[] }),
    !staff
      ? sb
          .from("environment_logs")
          .select("*")
          .eq("kategori", "kawal_malam")
          .eq("pelapor_id", user.id)
          .gte("created_at", tigaJam)
          .order("created_at", { ascending: false })
          .limit(1)
      : Promise.resolve({ data: [] as EnvLog[] }),
    staff
      ? sb
          .from("vacant_houses")
          .select("*")
          .eq("status", "aktif")
          .order("tanggal_pulang", { ascending: true })
          .limit(4)
      : Promise.resolve({ data: [] as Rumah[] }),
    ketua
      ? sb.from("residents").select("id", { count: "exact", head: true }).eq("terverifikasi", false).eq("peran", "warga")
      : Promise.resolve({ count: 0 }),
    ketua
      ? sb
          .from("environment_logs")
          .select("id", { count: "exact", head: true })
          .in("kategori", ["utilitas_listrik", "utilitas_air", "utilitas_jalan"])
          .eq("status", "aktif")
      : Promise.resolve({ count: 0 }),
    ketua
      ? sb
          .from("environment_logs")
          .select("id", { count: "exact", head: true })
          .in("kategori", ["utilitas_listrik", "utilitas_air", "utilitas_jalan"])
          .eq("status", "ditangani")
      : Promise.resolve({ count: 0 }),
  ]);

  const jadwal = j.data as Jadwal | null;
  const urutan = ["utilitas_listrik", "utilitas_air", "utilitas_jalan"];
  const util = ((u.data ?? []) as UtilRow[]).sort(
    (a, b) => urutan.indexOf(a.kategori) - urutan.indexOf(b.kategori)
  );
  const incoming = (inc.data ?? []) as EnvLog[];
  const kawal = ((kw.data ?? []) as EnvLog[])[0] ?? null;
  const rumahPrioritas = (rh.data ?? []) as Rumah[];

  return (
    <>
      {/* Shortcut Ringkas Dashboard Pak RT */}
      {ketua && (
        <Link href="/ketua-rt" className="card accent" style={{ textDecoration: "none", display: "block" }}>
          <div className="row between">
            <div className="row" style={{ gap: 12 }}>
              <div className="avatarGold">
                <Icon n="shieldCheck" />
              </div>
              <div>
                <h3 style={{ color: "#f3e3bf" }}>Dashboard Ketua RT</h3>
                <p className="muted" style={{ marginTop: 2 }}>
                  {(pendingUtil.count ?? 0)} lapor utilitas · {(activeIssues.count ?? 0)} gangguan · {(pendingVerif.count ?? 0)} verifikasi • Buat akun warga
                </p>
              </div>
            </div>
            <span className="gold">
              <Icon n="chevronRight" />
            </span>
          </div>
        </Link>
      )}

      {/* Tampilan khusus Petugas Ronda (sesuai dashboard_petugas_jagagang) */}
      {me.peran === "petugas" && jadwal && (
        <section className="card" aria-label="Status Patroli">
          <div className="row between" style={{ marginBottom: 4 }}>
            <h2 style={{ margin: 0 }}>Status Pos Malam Ini</h2>
            <span className={`pill ${jadwal.status_pos === "Aman" ? "ok" : "gold"}`}>
              <span className="statusDot" />
              {jadwal.status_pos}
            </span>
          </div>
          <PosToggle status={jadwal.status_pos} />
        </section>
      )}

      {incoming.length > 0 && <IncomingList logs={incoming} />}

      {/* Status Utilitas */}
      <section aria-label="Status Utilitas Lingkungan">
        <div className="secLabel">
          Status Utilitas · {fmtJam(new Date().toISOString())} WIB
        </div>
        <UtilGrid rows={util} peran={me.peran} />
        <p className="muted" style={{ marginTop: 8 }}>
          Ketuk indikator untuk melihat detail gangguan.
        </p>
      </section>

      {/* Prioritas Patroli Rumah Kosong untuk Petugas & Ketua RT */}
      {staff && <PatrolPriorityList rumah={rumahPrioritas} />}

      {/* Kartu Petugas Jaga (untuk Warga & Ketua RT) */}
      {me.peran !== "petugas" && (
        <section aria-label="Petugas Jaga">
          <div className="secLabel">Petugas Jaga</div>
          <div className="card">
            {jadwal ? (
              <>
                <div className="row">
                  <div className="avatarGold">
                    <Icon n="user" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: "1rem", color: "#f6ead0" }}>
                      {jadwal.petugas_nama}
                    </div>
                    <div className="row" style={{ gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                      <span className={`pill ${jadwal.status_pos === "Aman" ? "ok" : "gold"}`}>
                        <span className="statusDot" />
                        {jadwal.status_pos}
                      </span>
                      <span className="muted">
                        Shift {jadwal.hari} · {ago(jadwal.updated_at)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="grid2" style={{ marginTop: 12 }}>
                  <a className="btn plain sm" href={`tel:+${digits(jadwal.petugas_wa)}`}>
                    <Icon n="phone" />
                    Telepon
                  </a>
                  <a
                    className="btn plain sm"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={waLink(
                      jadwal.petugas_wa,
                      `Halo ${jadwal.petugas_nama}, saya ${me.nama} (${me.blok_rumah}) ingin menghubungi petugas ronda.`
                    )}
                  >
                    <Icon n="chat" />
                    WhatsApp
                  </a>
                </div>
                {ketua && <PosToggle status={jadwal.status_pos} />}
              </>
            ) : (
              <p className="muted">
                Jadwal hari {hari} belum diisi. Ketua RT dapat mengisinya di Panel RT atau tab Jadwal &amp; Log.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Aksi Darurat SOS & Minta Kawal */}
      <section className="emergencyBox" aria-label="Aksi Darurat dan Pengawalan">
        <SosCard
          blok={me.blok_rumah}
          petugas={
            jadwal
              ? { nama: jadwal.petugas_nama, wa: jadwal.petugas_wa, status_pos: jadwal.status_pos }
              : null
          }
        />
        {!staff && (
          <KawalCard
            aktif={kawal}
            defaultBlok={me.blok_rumah}
            petugas={jadwal ? { nama: jadwal.petugas_nama, wa: jadwal.petugas_wa } : null}
          />
        )}
      </section>
    </>
  );
}
