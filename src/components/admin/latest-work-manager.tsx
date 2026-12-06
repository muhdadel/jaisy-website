"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

export function LatestWorkManager({
  settings,
  projects,
}: {
  settings: {
    enabled: boolean;
    position: string;
    label: string;
    accent: string;
    showDesktop: boolean;
    showMobile: boolean;
    galleryEnabled: boolean;
    popupTitle: string;
    popupBody: string;
    projectIds: string[];
  };
  projects: { id: string; name: string }[];
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [form, setForm] = useState(settings);

  function toggleProject(id: string) {
    setForm((current) => {
      if (current.projectIds.includes(id)) {
        return { ...current, projectIds: current.projectIds.filter((item) => item !== id) };
      }
      if (current.projectIds.length >= 3) return current;
      return { ...current, projectIds: [...current.projectIds, id] };
    });
  }

  async function save() {
    const body = await adminRequest("/api/admin/latest-work", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        position: form.position === "left" ? "left" : "right",
      }),
    });
    if (toast.fromApi(body, "Latest Work saved.")) router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Latest Work</h1>
        <p className="mt-2 text-sm text-white/55">
          Choose up to three published projects for the floating widget. If none
          are selected, the widget is hidden on the public site.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
          Enabled
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.showDesktop} onChange={(e) => setForm({ ...form, showDesktop: e.target.checked })} />
          Desktop
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.showMobile} onChange={(e) => setForm({ ...form, showMobile: e.target.checked })} />
          Mobile
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.galleryEnabled} onChange={(e) => setForm({ ...form, galleryEnabled: e.target.checked })} />
          Expanded gallery
        </label>
        <label className="text-sm">
          Label
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
        </label>
        <label className="text-sm">
          Popup title
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={form.popupTitle} onChange={(e) => setForm({ ...form, popupTitle: e.target.value })} />
        </label>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {projects.map((project) => (
          <label key={project.id} className="flex items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={form.projectIds.includes(project.id)}
              onChange={() => toggleProject(project.id)}
            />
            <span>{project.name}</span>
          </label>
        ))}
        {projects.length === 0 ? (
          <p className="text-sm text-white/55">Publish a project to feature it here.</p>
        ) : null}
      </div>
      <button type="button" onClick={() => void save()} className="rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-ink-950">
        Save Latest Work
      </button>
    </div>
  );
}
