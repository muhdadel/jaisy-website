"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface IndustryRow {
  id: string;
  name: string;
  slug: string;
  _count: { projects: number };
}

export function IndustriesManager({ industries }: { industries: IndustryRow[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [name, setName] = useState("");
  const [reassign, setReassign] = useState<Record<string, string>>({});

  async function create() {
    const body = await adminRequest("/api/admin/industries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (toast.fromApi(body, "Industry created.")) {
      setName("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Industries</h1>
        <p className="mt-2 text-sm text-white/55">
          Deleting an industry that still has projects requires reassignment or detach.
        </p>
      </div>
      <div className="flex gap-3">
        <input className="flex-1 rounded-lg border border-white/10 bg-ink-950 px-3 py-2" placeholder="Industry name" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="button" onClick={() => void create()} className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950">
          Add industry
        </button>
      </div>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10">
        {industries.map((industry) => (
          <li key={industry.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
            <div>
              <p className="font-medium">{industry.name}</p>
              <p className="text-xs text-white/45">{industry._count.projects} linked projects</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {industry._count.projects > 0 ? (
                <select
                  className="rounded-lg border border-white/10 bg-ink-950 px-2 py-1 text-sm"
                  value={reassign[industry.id] ?? ""}
                  onChange={(event) =>
                    setReassign((current) => ({ ...current, [industry.id]: event.target.value }))
                  }
                >
                  <option value="">Reassign to…</option>
                  {industries
                    .filter((item) => item.id !== industry.id)
                    .map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                </select>
              ) : null}
              <ConfirmButton
                label="Delete"
                confirmLabel="Delete this industry?"
                onConfirm={async () => {
                  const target = reassign[industry.id];
                  const query = target
                    ? `?reassignToId=${encodeURIComponent(target)}`
                    : industry._count.projects > 0
                      ? "?detach=true"
                      : "";
                  const body = await adminRequest(`/api/admin/industries/${industry.id}${query}`, {
                    method: "DELETE",
                  });
                  if (toast.fromApi(body, "Industry deleted.")) router.refresh();
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
