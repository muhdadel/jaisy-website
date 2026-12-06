import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentActor } from "@/lib/auth/session";
import { env } from "@/lib/env";

export default async function AdminConsoleLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (!env.cmsEnabled) redirect("/admin/login");
  const actor = await getCurrentActor();
  if (!actor) redirect("/admin/login");

  return (
    <AdminShell
      user={{ name: actor.name, email: actor.email, role: actor.role }}
    >
      {children}
    </AdminShell>
  );
}
