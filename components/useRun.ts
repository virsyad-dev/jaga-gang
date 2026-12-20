"use client";
import { useTransition } from "react";
import { useToast } from "./Toast";
import type { Hasil } from "@/lib/types";

/** Menjalankan server action, menampilkan toast, dan memanggil callback berhasil / gagal. */
export function useRun() {
  const toast = useToast();
  const [pending, start] = useTransition();
  function run(
    fn: () => Promise<Hasil>,
    sesudah?: (r: Hasil) => void,
    bilaGagal?: (pesan: string) => void
  ) {
    start(async () => {
      try {
        const r = await fn();
        toast(r.pesan);
        if (r.ok) {
          sesudah?.(r);
        } else {
          bilaGagal?.(r.pesan);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Terjadi kesalahan koneksi ke server.";
        toast(msg);
        bilaGagal?.(msg);
      }
    });
  }
  return { run, pending };
}
