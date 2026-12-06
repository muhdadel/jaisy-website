"use client";

import { useState } from "react";

export function AdminNotice({
  message,
  tone = "ok",
}: {
  message: string | null;
  tone?: "ok" | "error";
}) {
  if (!message) return null;
  return (
    <p className={tone === "error" ? "text-sm text-brand-pink" : "text-sm text-brand-blue"}>
      {message}
    </p>
  );
}

export function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button type="button" className="text-sm text-white/50 hover:text-brand-pink" onClick={() => setOpen(true)}>
        {label}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className="text-white/55">{confirmLabel}</span>
      <button
        type="button"
        disabled={busy}
        className="text-brand-pink"
        onClick={() => {
          setBusy(true);
          void onConfirm().finally(() => {
            setBusy(false);
            setOpen(false);
          });
        }}
      >
        {busy ? "…" : "Yes"}
      </button>
      <button type="button" onClick={() => setOpen(false)}>
        No
      </button>
    </span>
  );
}
