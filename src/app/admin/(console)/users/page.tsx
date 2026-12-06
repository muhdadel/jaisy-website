import { redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { listAdminUsers } from "@/lib/services/auth-service";
import { UsersManager } from "@/components/admin/users-manager";

export default async function AdminUsersPage() {
  const actor = await getCurrentActor();
  if (!actor || actor.role !== "SUPER_ADMIN") redirect("/admin");
  const users = await listAdminUsers(actor);
  return <UsersManager users={users} currentUserId={actor.id} />;
}
