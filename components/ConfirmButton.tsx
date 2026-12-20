"use client";
import { useState, type ReactNode } from "react";
import { Sheet } from "./Sheet";

export function ConfirmButton({ label, title, message, okLabel, danger, className = "", onConfirm }:
  { label: ReactNode; title: string; message: string; okLabel: string; danger?: boolean; className?: string; onConfirm: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`btn ${className}`} onClick={() => setOpen(true)}>{label}</button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <p style={{ marginBottom: 14 }}>{message}</p>
        <div className="acts">
          <button type="button" className="btn plain" onClick={() => setOpen(false)}>Batal</button>
          <button type="button" className={`btn ${danger ? "danger" : ""}`} onClick={() => { setOpen(false); onConfirm(); }}>{okLabel}</button>
        </div>
      </Sheet>
    </>
  );
}
