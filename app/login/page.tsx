"use client";
import { useActionState, useState } from "react";
import { masuk, type FormState } from "@/app/auth-actions";
import { Icon } from "@/components/Icon";
import { NusantaraBanner } from "@/components/NusantaraBanner";

const RT_LABEL = process.env.NEXT_PUBLIC_RT_LABEL ?? "RT 04 / RW 02";

export default function LoginPage() {
  const [state, action, pending] = useActionState<FormState | null, FormData>(masuk, null);
  const [showPw, setShowPw] = useState(false);

  return (
    <div className="shell" style={{ justifyContent: "space-between", paddingBottom: 28 }}>
      <div className="stack" style={{ gap: 18 }}>
        <section className="brandSection">
          <div className="logoBadge" aria-hidden="true">
            <Icon n="shieldCheck" className="" />
          </div>
          <h1 className="brandTitle">JagaGang</h1>
          <p className="brandSub">Aplikasi Keamanan Warga RT / RW</p>
        </section>

        <NusantaraBanner tagline="Selamat datang di JagaGang" />

        <form className="card" action={action}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              required
              autoComplete="email"
              placeholder="nama@email.com"
            />
          </div>

          <div className="field">
            <label htmlFor="password">Kata Sandi</label>
            <div className="pwWrap">
              <input
                id="password"
                name="password"
                type={showPw ? "text" : "password"}
                required
                minLength={6}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
              />
              <button
                type="button"
                className="pwToggle"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              >
                {showPw ? "Tutup" : "Lihat"}
              </button>
            </div>
          </div>

          <label className="consentRow" htmlFor="consent">
            <input id="consent" name="consent" type="checkbox" required />
            <span>
              Saya menyetujui penggunaan data pribadi (nama, nomor rumah, dan kontak) untuk keamanan lingkungan {RT_LABEL}.
            </span>
          </label>

          {state?.pesan && (
            <p className={state.ok ? "ok" : "err"} role="alert" style={{ marginBottom: 10 }}>
              {state.pesan}
            </p>
          )}

          <button className="btn full" type="submit" disabled={pending}>
            {pending ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <aside className="rtNote">
          <div className="noteIcon" aria-hidden="true">i</div>
          <div className="noteContent">
            <strong>Akun dibuat oleh pengurus RT</strong>
            Pendaftaran mandiri dinonaktifkan. Hubungi Ketua RT atau Admin lingkungan jika Anda belum menerima email dan kata sandi.
          </div>
        </aside>

        <a className="btn plain full" href="tel:112">
          <Icon n="phone" />
          Darurat? Telepon 112
        </a>
      </div>

      <footer className="muted" style={{ textAlign: "center", paddingTop: 18 }}>
        JagaGang • {RT_LABEL}
      </footer>
    </div>
  );
}
