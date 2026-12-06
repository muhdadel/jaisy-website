"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface ServiceRow {
  id: string;
  title: string;
  slug: string;
  summary: string;
  visible: boolean;
  status: string;
  _count: { projects: number };
}

export function ServicesManager({ services }: { services: ServiceRow[] }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");

  async function create() {
    const body = await adminRequest("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        summary,
        intro: summary,
        bullets: [],
        iconKey: "booth",
        accent: "PINK",
      }),
    });
    if (toast.fromApi(body, "Service created.")) {
      setTitle("");
      setSummary("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Services</h1>
        <p className="mt-2 text-sm text-white/55">
          Renaming a service updates every project and page that uses it.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" placeholder="Service name" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2" placeholder="Summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
        <button type="button" onClick={() => void create()} className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950">
          Add service
        </button>
      </div>
      <ul className="divide-y divide-white/10 rounded-2xl border border-white/10">
        {services.map((service) => (
          <li key={service.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
            <div>
              <p className="font-medium">{service.title}</p>
              <p className="text-xs text-white/45">
                {service.slug} · {service._count.projects} projects · {service.status}
              </p>
            </div>
            <ConfirmButton
              label="Delete"
              confirmLabel="Delete this service?"
              onConfirm={async () => {
                const body = await adminRequest(`/api/admin/services/${service.id}`, { method: "DELETE" });
                if (toast.fromApi(body, "Service deleted.")) router.refresh();
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
