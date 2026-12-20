"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

/** Bottom sheet memakai <dialog> bawaan (fokus terkunci & Esc menutup otomatis). */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheetDlg"
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="sheet">
        <div className="sheetHandle" aria-hidden="true" />
        <div className="sheetHead">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="muted" style={{ marginTop: 2 }}>{subtitle}</p>}
          </div>
          <button type="button" className="sheetClose" aria-label="Tutup" onClick={onClose}>
            <Icon n="x" />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
