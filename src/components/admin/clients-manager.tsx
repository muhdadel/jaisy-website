"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface ClientRow {
  id: string;
  name: string;
  visible: boolean;
  logoUrl: string | null;
}

export function ClientsManager({ clients }: { clients: ClientRow[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [name, setName] = useState("");

  async function create() {
    const body = await adminRequest("/api/admin/catalog/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (toast.fromApi(body, "Client created.")) {
      setName("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Clients</h1>
        <p className="mt-2 text-sm text-white/55">
          Open a client to upload or replace its logo. Logos appear in the
          Trusted By marquee on the public site.
        </p>
      </div>
      <div className="flex gap-3">
        <input
          className="flex-1 rounded-lg border border-white/10 bg-ink-950 px-3 py-2"
          placeholder="Client name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button
          type="button"
          onClick={() => void create()}
          className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950"
        >
          Add client
        </button>
      </div>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10">
        {clients.map((client) => (
          <li key={client.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="flex min-w-0 items-center gap-4">
              {client.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={client.logoUrl} alt="" className="h-10 w-16 object-contain" />
              ) : (
                <span className="flex h-10 w-16 items-center justify-center rounded bg-white/5 text-[10px] text-white/55">
                  No logo
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-medium">{client.name}</p>
                <p className="text-xs text-white/45">{client.visible ? "Visible" : "Hidden"}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-4">
              <Link href={`/admin/clients/${client.id}`} className="text-sm text-brand-pink hover:text-white">
                Logo & details
              </Link>
              <ConfirmButton
                label="Delete"
                confirmLabel="Delete this client?"
                onConfirm={async () => {
                  const body = await adminRequest(`/api/admin/catalog/clients/${client.id}`, {
                    method: "DELETE",
                  });
                  if (toast.fromApi(body, "Client deleted.")) router.refresh();
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
