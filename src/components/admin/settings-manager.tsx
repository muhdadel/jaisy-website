"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

export function SettingsManager({
  settings,
}: {
  settings: {
    name: string;
    tagline: string;
    footerTagline: string;
    description: string;
    url: string;
    primaryCtaLabel: string;
    phones: string[];
    addressLines: string[];
    mapQuery: string;
    closingLine: string;
    seoTitle: string;
    seoTitleTemplate: string;
    seoDescription: string;
    seoKeywords: string[];
  };
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [form, setForm] = useState({
    ...settings,
    phones: settings.phones.join(", "),
    addressLines: settings.addressLines.join("\n"),
    seoKeywords: settings.seoKeywords.join(", "),
  });

  async function save() {
    const body = await adminRequest("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        phones: form.phones.split(",").map((item) => item.trim()).filter(Boolean),
        addressLines: form.addressLines.split("\n").map((item) => item.trim()).filter(Boolean),
        seoKeywords: form.seoKeywords.split(",").map((item) => item.trim()).filter(Boolean),
      }),
    });
    if (toast.fromApi(body, "Settings saved.")) router.refresh();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Global Settings</h1>
      {(
        [
          ["name", "Brand name"],
          ["tagline", "Tagline"],
          ["footerTagline", "Footer tagline"],
          ["primaryCtaLabel", "Primary CTA"],
          ["url", "Website URL"],
          ["seoTitle", "SEO title"],
          ["seoTitleTemplate", "SEO title template"],
          ["closingLine", "Closing line"],
          ["mapQuery", "Map query"],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="block text-sm">
          {label}
          <input
            className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2"
            value={form[key]}
            onChange={(event) => setForm({ ...form, [key]: event.target.value })}
          />
        </label>
      ))}
      <label className="block text-sm">
        Description
        <textarea className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      <label className="block text-sm">
        Phones (comma separated)
        <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={form.phones} onChange={(e) => setForm({ ...form, phones: e.target.value })} />
      </label>
      <label className="block text-sm">
        Address (one line per row)
        <textarea className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" rows={3} value={form.addressLines} onChange={(e) => setForm({ ...form, addressLines: e.target.value })} />
      </label>
      <button type="button" onClick={() => void save()} className="rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-ink-950">
        Save settings
      </button>
    </div>
  );
}
