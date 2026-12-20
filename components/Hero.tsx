import Link from "next/link";
import { Icon } from "./Icon";
import { logout } from "./logout";
import { NusantaraBanner } from "./NusantaraBanner";
import type { Peran } from "@/lib/types";

const RT_LABEL = process.env.NEXT_PUBLIC_RT_LABEL ?? "RT 04 / RW 02";

export function Hero({
  nama,
  blok,
  peran,
  subText,
}: {
  nama: string;
  blok: string;
  peran: Peran;
  subText?: string;
}) {
  const tagline =
    peran === "ketua_rt"
      ? `Pantau lingkungan ${RT_LABEL}`
      : peran === "petugas"
        ? "Semangat ronda malam ini"
        : "Jaga gang bareng, tidur tenang";

  const judul =
    peran === "ketua_rt"
      ? `Halo, ${nama}`
      : peran === "petugas"
        ? `Dashboard Petugas`
        : `Halo, ${nama} (${blok})`;

  const sub =
    subText ??
    (peran === "ketua_rt"
      ? `${RT_LABEL} • Ketua RT`
      : peran === "petugas"
        ? `${nama} • Shift Ronda Malam`
        : `${RT_LABEL} • Lingkungan Aman`);

  return (
    <header className="stack" style={{ gap: 12 }}>
      <NusantaraBanner tagline={tagline} />
      <div className="headerRow">
        <div style={{ minWidth: 0 }}>
          <h1 className="pageTitle">{judul}</h1>
          <p className="pageSub">{sub}</p>
        </div>
        <div className="headerActions">
          {peran === "ketua_rt" && (
            <Link href="/ketua-rt" className="iconBtn" aria-label="Buka Panel Ketua RT" title="Panel Ketua RT">
              <Icon n="shieldCheck" />
              <span>Panel RT</span>
            </Link>
          )}
          <form action={logout}>
            <button className="iconBtn" type="submit" aria-label="Keluar dari akun" title="Keluar">
              <Icon n="logout" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
