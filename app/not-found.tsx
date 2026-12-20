import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <div className="shell" style={{ justifyContent: "center", textAlign: "center" }}>
      <div className="card stack" style={{ gap: 12, padding: 24 }}>
        <div className="avatarGold" style={{ margin: "0 auto" }}>
          <Icon n="info" />
        </div>
        <h1 className="pageTitle">Halaman Tidak Ditemukan</h1>
        <p className="muted">Tautan yang Anda buka tidak tersedia atau sudah dipindahkan.</p>
        <Link href="/" className="btn full" style={{ marginTop: 6 }}>
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
