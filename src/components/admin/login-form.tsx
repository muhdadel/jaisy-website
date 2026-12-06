"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

export function LoginForm() {
  const router = useRouter();
  const toast = useAdminToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const body = await adminRequest("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (!toast.fromApi(body, "Signed in.")) return;
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="space-y-5">
      <label className="block">
        <span className="mb-1.5 block text-xs uppercase tracking-wider text-white/50">
          Email
        </span>
        <input
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-ink-950 px-4 py-3 outline-none ring-brand-pink/40 focus:ring-2"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs uppercase tracking-wider text-white/50">
          Password
        </span>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-ink-950 px-4 py-3 outline-none ring-brand-pink/40 focus:ring-2"
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-brand-pink px-5 py-3 text-sm font-semibold text-ink-950 disabled:opacity-60"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
