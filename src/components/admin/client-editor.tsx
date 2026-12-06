"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface LogoFile {
  id: string;
  url: string;
  originalName: string;
}

export function ClientEditor({
  client,
  library,
}: {
  client: {
    id: string;
    name: string;
    visible: boolean;
    logoMediaId: string | null;
    logoUrl: string | null;
    logoName: string | null;
  };
  library: LogoFile[];
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [name, setName] = useState(client.name);
  const [visible, setVisible] = useState(client.visible);
  const [logo, setLogo] = useState<LogoFile | null>(
    client.logoMediaId && client.logoUrl
      ? {
          id: client.logoMediaId,
          url: client.logoUrl,
          originalName: client.logoName ?? "logo",
        }
      : null,
  );
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const available = useMemo(
    () => library.filter((item) => item.id !== logo?.id),
    [library, logo],
  );

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    const data = new FormData();
    data.append("file", files[0]!);
    const body = await adminRequest<LogoFile[]>("/api/admin/media", { method: "POST", body: data });
    setBusy(false);
    if (!body.success || !body.data?.[0]) {
      toast.error(body.error?.message ?? "Upload failed.");
      return;
    }
    setLogo(body.data[0]);
    toast.success("Logo uploaded. Save to apply it on the website.");
  }

  async function save() {
    setBusy(true);
    const body = await adminRequest(`/api/admin/catalog/clients/${client.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        visible,
        logoMediaId: logo?.id ?? null,
      }),
    });
    setBusy(false);
    if (toast.fromApi(body, "Client saved.")) router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/clients" className="text-sm text-white/50 hover:text-white">
          ← All clients
        </Link>
        <h1 className="mt-3 text-3xl font-semibold">{client.name}</h1>
        <p className="mt-2 text-sm text-white/55">
          Upload a logo or pick one from the media library. PNG with a transparent
          background works best in the marquee.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Client name
          <input
            className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input
            type="checkbox"
            checked={visible}
            onChange={(event) => setVisible(event.target.checked)}
          />
          Visible on the website
        </label>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">Logo</h2>
          <div className="flex flex-wrap gap-3">
            <label className="cursor-pointer rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950">
              {busy ? "Uploading…" : "Upload logo"}
              <input
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => {
                  void upload(event.target.files);
                  event.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              className="rounded-full border border-white/15 px-4 py-2 text-sm"
              onClick={() => setPickerOpen((open) => !open)}
            >
              {pickerOpen ? "Hide library" : "Add from media library"}
            </button>
          </div>
        </div>

        <label
          className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 px-6 py-8 text-sm text-white/55"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void upload(event.dataTransfer.files);
          }}
        >
          Drop a logo here, or click Upload logo
          <input
            type="file"
            className="hidden"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(event) => {
              void upload(event.target.files);
              event.target.value = "";
            }}
          />
        </label>

        {pickerOpen ? (
          <div className="grid gap-3 rounded-2xl border border-white/10 p-4 sm:grid-cols-3 xl:grid-cols-5">
            {available.length === 0 ? (
              <p className="col-span-full text-sm text-white/45">
                No other images in the library. Upload a logo above.
              </p>
            ) : (
              available.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="overflow-hidden rounded-xl border border-white/10 text-left hover:border-brand-pink/50"
                  onClick={() => setLogo(item)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.url} alt="" className="h-24 w-full bg-ink-900 object-contain p-3" />
                  <span className="block truncate px-2 py-2 text-xs">{item.originalName}</span>
                </button>
              ))
            )}
          </div>
        ) : null}

        {logo ? (
          <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-white/10 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo.url} alt={name} className="h-24 w-40 object-contain" />
            <div>
              <p className="text-sm font-medium">{logo.originalName}</p>
              <ConfirmButton
                label="Remove logo"
                confirmLabel="Remove this logo from the client?"
                onConfirm={async () => {
                  setLogo(null);
                }}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm text-white/45">This client has no logo yet.</p>
        )}
      </section>

      <button
        type="button"
        disabled={busy}
        onClick={() => void save()}
        className="rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-ink-950 disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save client"}
      </button>
    </div>
  );
}
