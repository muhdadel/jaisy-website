"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/pages", label: "Pages" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/industries", label: "Industries" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/latest-work", label: "Latest Work" },
  { href: "/admin/media", label: "Media Library" },
  { href: "/admin/navigation", label: "Navigation" },
  { href: "/admin/settings", label: "Global Settings", superAdmin: true },
  { href: "/admin/users", label: "Users & Permissions", superAdmin: true },
] as const;

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: "SUPER_ADMIN" | "EDITOR" };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useAdminToast();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    const body = await adminRequest("/api/auth/session", { method: "DELETE" });
    if (!toast.fromApi(body, "Signed out.")) {
      setBusy(false);
      return;
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-ink-950 text-fg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/10 bg-ink-900/80 px-4 py-6 lg:block">
        <p className="px-3 text-xs uppercase tracking-[0.2em] text-brand-pink">
          Jaisy CMS
        </p>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.filter(
            (item) => !("superAdmin" in item && item.superAdmin) || user.role === "SUPER_ADMIN",
          ).map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm transition",
                  active
                    ? "bg-white/10 text-white"
                    : "text-white/60 hover:bg-white/5 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-4 sm:px-8">
          <div>
            <p className="text-sm font-medium">{user.name}</p>
            <p className="text-xs text-white/50">
              {user.email} · {user.role === "SUPER_ADMIN" ? "Super Admin" : "Editor"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-sm text-white/60 hover:text-white">
              View site
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={busy}
              className="rounded-full border border-white/15 px-4 py-1.5 text-sm hover:border-brand-pink/60"
            >
              {busy ? "Signing out…" : "Log out"}
            </button>
          </div>
        </header>
        <div className="px-4 py-8 sm:px-8">{children}</div>
      </div>
    </div>
  );
}
