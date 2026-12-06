import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { getSettingsRecord } from "@/lib/services/settings-service";
import { SettingsManager } from "@/components/admin/settings-manager";

export default async function AdminSettingsPage() {
  const actor = await getCurrentActor();
  if (actor?.role !== "SUPER_ADMIN") redirect("/admin");
  const settings = await getSettingsRecord();
  return <SettingsManager settings={settings} />;
}
