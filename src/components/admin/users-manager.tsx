"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "EDITOR";
  createdAt: string;
}

export function UsersManager({
  users,
  currentUserId,
}: {
  users: UserRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"EDITOR" | "SUPER_ADMIN">("EDITOR");

  async function create() {
    const body = await adminRequest("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, password, role }),
    });
    if (toast.fromApi(body, "User created.")) {
      setEmail("");
      setName("");
      setPassword("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Users & Permissions</h1>
        <p className="mt-2 text-sm text-white/55">
          Super Admins manage accounts. Editors can manage content only.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" placeholder="Password (12+ characters)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <select className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={role} onChange={(e) => setRole(e.target.value as "EDITOR" | "SUPER_ADMIN")}>
          <option value="EDITOR">Editor</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>
        <button type="button" onClick={() => void create()} className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950 sm:col-span-2">
          Create administrator
        </button>
      </div>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10">
        {users.map((user) => (
          <li key={user.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{user.name}</p>
              <p className="text-xs text-white/45">
                {user.email} · {user.role}
              </p>
            </div>
            {user.id === currentUserId ? (
              <span className="text-xs text-white/40">You</span>
            ) : (
              <ConfirmButton
                label="Delete"
                confirmLabel="Delete this administrator?"
                onConfirm={async () => {
                  const body = await adminRequest(`/api/admin/users/${user.id}`, { method: "DELETE" });
                  if (toast.fromApi(body, "User deleted.")) router.refresh();
                }}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
