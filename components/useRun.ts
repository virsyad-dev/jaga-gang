"use client";
import { useTransition } from "react";
import { useToast } from "./Toast";
import type { Hasil } from "@/lib/types";

/** Menjalankan server action, menampilkan toast, dan memanggil `sesudah` bila berhasil. */
export function useRun() {
  const toast = useToast();
  const [pending, start] = useTransition();
  function run(fn: () => Promise<Hasil>, sesudah?: (r: Hasil) => void) {
    start(async () => {
      const r = await fn();
      toast(r.pesan);
      if (r.ok && sesudah) sesudah(r);
    });
  }
  return { run, pending };
}
