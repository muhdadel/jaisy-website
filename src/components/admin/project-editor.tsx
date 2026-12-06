"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface ProjectMediaItem {
  mediaId: string;
  caption: string;
  alt: string;
  isCover: boolean;
  url: string;
  kind: "IMAGE" | "VIDEO";
  originalName: string;
}

interface LibraryItem {
  id: string;
  url: string;
  kind: "IMAGE" | "VIDEO";
  originalName: string;
}

export function ProjectEditor({
  project,
  library,
  services,
  industries,
}: {
  project: {
    id: string;
    name: string;
    slug: string;
    shortDescription: string;
    coverMediaId: string | null;
    serviceIds: string[];
    industryIds: string[];
    media: ProjectMediaItem[];
  };
  library: LibraryItem[];
  services: { id: string; title: string }[];
  industries: { id: string; name: string }[];
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [name, setName] = useState(project.name);
  const [shortDescription, setShortDescription] = useState(project.shortDescription);
  const [serviceIds, setServiceIds] = useState(project.serviceIds);
  const [industryIds, setIndustryIds] = useState(project.industryIds);
  const [items, setItems] = useState(project.media);
  const [coverMediaId, setCoverMediaId] = useState(project.coverMediaId);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const attachedIds = useMemo(
    () => new Set(items.map((item) => item.mediaId)),
    [items],
  );
  const available = library.filter((item) => !attachedIds.has(item.id));

  function attach(files: LibraryItem[]) {
    setItems((current) => [
      ...current,
      ...files.map((file, index) => ({
        mediaId: file.id,
        caption: "",
        alt: file.originalName,
        isCover: current.length === 0 && index === 0 && !coverMediaId,
        url: file.url,
        kind: file.kind,
        originalName: file.originalName,
      })),
    ]);
    setCoverMediaId((current) => current ?? files[0]?.id ?? null);
  }

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    const data = new FormData();
    Array.from(files).forEach((file) => data.append("files", file));
    const body = await adminRequest<LibraryItem[]>("/api/admin/media", { method: "POST", body: data });
    setBusy(false);
    if (!body.success || !body.data) {
      toast.error(body.error?.message ?? "Upload failed.");
      return;
    }
    attach(body.data);
    toast.success("Files uploaded and added to this project.");
  }

  async function save() {
    setBusy(true);
    const body = await adminRequest(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        shortDescription,
        serviceIds,
        industryIds,
        coverMediaId,
        thumbnailMediaId: coverMediaId,
        media: items.map((item, index) => ({
          mediaId: item.mediaId,
          caption: item.caption,
          alt: item.alt,
          isCover: item.mediaId === coverMediaId || (coverMediaId === null && index === 0),
        })),
      }),
    });
    setBusy(false);
    if (toast.fromApi(body, "Project saved.")) router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/projects" className="text-sm text-white/50 hover:text-white">
          ← All projects
        </Link>
        <h1 className="mt-3 text-3xl font-semibold">{project.name}</h1>
        <p className="mt-2 text-sm text-white/55">
          Upload or pick images and videos here. They appear on the public
          website wherever this project is shown.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Project name
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="text-sm">
          Short description
          <input className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2" value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} />
        </label>
        <label className="text-sm">
          Service
          <select
            className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2"
            value={serviceIds[0] ?? ""}
            onChange={(event) => setServiceIds(event.target.value ? [event.target.value] : [])}
          >
            {services.map((service) => (
              <option key={service.id} value={service.id}>{service.title}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Industry
          <select
            className="mt-1 w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2"
            value={industryIds[0] ?? ""}
            onChange={(event) => setIndustryIds(event.target.value ? [event.target.value] : [])}
          >
            <option value="">None</option>
            {industries.map((industry) => (
              <option key={industry.id} value={industry.id}>{industry.name}</option>
            ))}
          </select>
        </label>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">Images & videos</h2>
          <div className="flex flex-wrap gap-3">
            <label className="cursor-pointer rounded-full bg-brand-pink px-4 py-2 text-sm font-semibold text-ink-950">
              {busy ? "Uploading…" : "Upload files"}
              <input
                type="file"
                multiple
                className="hidden"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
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
          Drop images or videos here, or click Upload files
          <input
            type="file"
            multiple
            className="hidden"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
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
                No unused files. Upload new ones, or open Media Library first.
              </p>
            ) : (
              available.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="overflow-hidden rounded-xl border border-white/10 text-left hover:border-brand-pink/50"
                  onClick={() => attach([item])}
                >
                  <MediaPreview item={item} />
                  <span className="block truncate px-2 py-2 text-xs">{item.originalName}</span>
                </button>
              ))
            )}
          </div>
        ) : null}

        {items.length === 0 ? (
          <p className="text-sm text-white/45">This project has no media yet.</p>
        ) : (
          <ul className="space-y-4">
            {items.map((item, index) => (
              <li key={item.mediaId} className="grid gap-4 rounded-2xl border border-white/10 p-4 lg:grid-cols-[180px_1fr]">
                <MediaPreview item={item} />
                <div className="space-y-3">
                  <p className="text-sm font-medium">
                    {item.originalName}
                    <span className="ml-2 text-xs uppercase text-white/40">{item.kind}</span>
                    {coverMediaId === item.mediaId ? (
                      <span className="ml-2 text-xs text-brand-pink">Cover</span>
                    ) : null}
                  </p>
                  <input
                    className="w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm"
                    placeholder="Caption"
                    value={item.caption}
                    onChange={(event) => {
                      const caption = event.target.value;
                      setItems((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index ? { ...entry, caption } : entry,
                        ),
                      );
                    }}
                  />
                  <input
                    className="w-full rounded-lg border border-white/10 bg-ink-950 px-3 py-2 text-sm"
                    placeholder="Alt text"
                    value={item.alt}
                    onChange={(event) => {
                      const alt = event.target.value;
                      setItems((current) =>
                        current.map((entry, entryIndex) =>
                          entryIndex === index ? { ...entry, alt } : entry,
                        ),
                      );
                    }}
                  />
                  <div className="flex flex-wrap gap-4">
                    <button
                      type="button"
                      className="text-sm text-white/60 hover:text-white"
                      onClick={() => setCoverMediaId(item.mediaId)}
                    >
                      Set as cover
                    </button>
                    <ConfirmButton
                      label="Remove from project"
                      confirmLabel="Remove this file from the project?"
                      onConfirm={async () => {
                        const remaining = items.filter((entry) => entry.mediaId !== item.mediaId);
                        setItems(remaining);
                        if (coverMediaId === item.mediaId) {
                          setCoverMediaId(remaining[0]?.mediaId ?? null);
                        }
                      }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        disabled={busy}
        onClick={() => void save()}
        className="rounded-full bg-brand-pink px-5 py-2 text-sm font-semibold text-ink-950 disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save project"}
      </button>
    </div>
  );
}

function MediaPreview({
  item,
}: {
  item: { url: string; kind: "IMAGE" | "VIDEO"; originalName: string };
}) {
  if (item.kind === "VIDEO") {
    return (
      <video src={item.url} className="h-36 w-full rounded-xl object-cover" muted controls preload="metadata" />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.url} alt={item.originalName} className="h-36 w-full rounded-xl object-cover" />
  );
}
