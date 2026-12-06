"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface Section {
  id: string;
  key: string;
  label: string;
  visible: boolean;
  order: number;
  publishedPayload: unknown;
  draftPayload: unknown;
}

interface PageRecord {
  id: string;
  title: string;
  slug: string;
  seoTitle: string | null;
  seoDescription: string | null;
  status: string;
  sections: Section[];
}

export function PageEditor({ page }: { page: PageRecord }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [seoTitle, setSeoTitle] = useState(page.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(page.seoDescription ?? "");
  const [activeId, setActiveId] = useState(page.sections[0]?.id ?? "");
  const active = page.sections.find((section) => section.id === activeId) ?? page.sections[0];
  const initialJson = useMemo(
    () =>
      JSON.stringify(active?.draftPayload ?? active?.publishedPayload ?? {}, null, 2),
    [active],
  );
  const [payload, setPayload] = useState(initialJson);
  const [visible, setVisible] = useState(active?.visible ?? true);

  async function savePage() {
    const body = await adminRequest(`/api/admin/pages/${page.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        slug,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
      }),
    });
    if (toast.fromApi(body, "Page saved.")) router.refresh();
  }

  async function saveSection(publish: boolean) {
    if (!active) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload) as unknown;
    } catch {
      toast.error("Section JSON is invalid.");
      return;
    }
    const body = await adminRequest(
      `/api/admin/pages/${page.id}/sections/${active.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visible,
          payload: parsed,
          saveAsDraft: !publish,
        }),
      },
    );
    if (toast.fromApi(body, publish ? "Section published." : "Draft saved.")) router.refresh();
  }

  async function publishPage() {
    const body = await adminRequest(`/api/admin/pages/${page.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "publish" }),
    });
    if (toast.fromApi(body, "Page published.")) router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">{page.title}</h1>
        <p className="mt-2 text-sm text-white/55">Status: {page.status}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          Title
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="block text-sm">
          Slug
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={slug} onChange={(e) => setSlug(e.target.value)} />
        </label>
        <label className="block text-sm sm:col-span-2">
          SEO title
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
        </label>
        <label className="block text-sm sm:col-span-2">
          SEO description
          <textarea className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" rows={3} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void savePage()} className="rounded-full border border-white/15 px-4 py-2 text-sm">
          Save page
        </button>
        <button type="button" onClick={() => void publishPage()} className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950">
          Publish page
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <ol className="space-y-1">
          {page.sections.map((section) => (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => {
                  setActiveId(section.id);
                  setVisible(section.visible);
                  setPayload(
                    JSON.stringify(
                      section.draftPayload ?? section.publishedPayload ?? {},
                      null,
                      2,
                    ),
                  );
                }}
                className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                  section.id === active?.id ? "bg-white/10" : "hover:bg-white/5"
                }`}
              >
                {section.label}
              </button>
            </li>
          ))}
        </ol>
        {active ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">{active.label}</h2>
              <label className="text-sm">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(event) => setVisible(event.target.checked)}
                  className="mr-2"
                />
                Visible
              </label>
            </div>
            <textarea
              className="min-h-[320px] w-full rounded-xl border border-white/10 bg-ink-950 p-3 font-mono text-xs"
              value={payload}
              onChange={(event) => setPayload(event.target.value)}
            />
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => void saveSection(false)} className="rounded-full border border-white/15 px-4 py-2 text-sm">
                Save draft
              </button>
              <button type="button" onClick={() => void saveSection(true)} className="rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950">
                Publish section
              </button>
              <ConfirmButton
                label="Delete section"
                confirmLabel="Delete this section?"
                onConfirm={async () => {
                  const body = await adminRequest(`/api/admin/pages/${page.id}/sections/${active.id}`, {
                    method: "DELETE",
                  });
                  if (toast.fromApi(body, "Section deleted.")) router.refresh();
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
