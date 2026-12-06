"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface NavRow {
  id: string;
  location: string;
  label: string;
  href: string;
  visible: boolean;
  order: number;
}

interface LinkRow {
  id: string;
  label: string;
  url: string;
  visible: boolean;
  platform: string;
}

export function NavigationManager({
  items,
  platformLinks,
}: {
  items: NavRow[];
  platformLinks: LinkRow[];
}) {
  const router = useRouter();
  const toast = useAdminToast();

  async function saveLink(id: string, url: string, visible: boolean) {
    const body = await adminRequest(`/api/admin/catalog/platform-links/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, visible }),
    });
    if (toast.fromApi(body, "Link saved.")) router.refresh();
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-semibold">Navigation</h1>
        <p className="mt-2 text-sm text-white/55">
          Header, footer destinations, and social platform URLs.
        </p>
      </div>
      <section>
        <h2 className="text-lg font-medium">Header</h2>
        <ul className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span>
                {item.label} <span className="text-white/40">{item.href}</span>
              </span>
              <ConfirmButton
                label="Delete"
                confirmLabel="Remove this item?"
                onConfirm={async () => {
                  const body = await adminRequest(`/api/admin/navigation/${item.id}`, { method: "DELETE" });
                  if (toast.fromApi(body, "Navigation item deleted.")) router.refresh();
                }}
              />
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-lg font-medium">Social & platform links</h2>
        <ul className="mt-4 space-y-3">
          {platformLinks.map((link) => (
            <PlatformRow key={link.id} link={link} onSave={saveLink} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function PlatformRow({
  link,
  onSave,
}: {
  link: LinkRow;
  onSave: (id: string, url: string, visible: boolean) => Promise<void>;
}) {
  const [url, setUrl] = useState(link.url);
  const [visible, setVisible] = useState(link.visible);
  return (
    <li className="grid gap-3 rounded-xl border border-white/10 p-4 sm:grid-cols-[140px_1fr_auto_auto]">
      <p className="text-sm font-medium">{link.label}</p>
      <input className="rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm" value={url} onChange={(e) => setUrl(e.target.value)} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
        Visible
      </label>
      <button type="button" className="text-sm text-brand-pink" onClick={() => void onSave(link.id, url, visible)}>
        Save
      </button>
    </li>
  );
}
