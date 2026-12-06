"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { adminRequest } from "@/components/admin/admin-api";

interface MediaItem {
  id: string;
  url: string;
  originalName: string;
  kind: "IMAGE" | "VIDEO";
  sizeBytes: number;
  mimeType: string;
  createdAt: Date | string;
}

export function MediaManager({
  initial,
}: {
  initial: { items: MediaItem[]; total: number };
}) {
  const router = useRouter();
  const toast = useAdminToast();
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    const data = new FormData();
    Array.from(files).forEach((file) => data.append("files", file));
    const body = await adminRequest("/api/admin/media", { method: "POST", body: data });
    setBusy(false);
    if (toast.fromApi(body, "Upload complete.")) router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Media Library</h1>
        <p className="mt-2 text-sm text-white/55">
          Images and videos are stored as files, not in the database. {initial.total} files.
        </p>
      </div>
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 px-6 py-10 text-sm text-white/60">
        {busy ? "Uploading…" : "Drop files here or click to upload images and videos"}
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(event) => void upload(event.target.files)}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {initial.items.map((item) => (
          <figure key={item.id} className="overflow-hidden rounded-2xl border border-white/10">
            {item.kind === "VIDEO" ? (
              <video src={item.url} className="h-40 w-full object-cover" muted controls preload="metadata" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.url} alt={item.originalName} className="h-40 w-full object-cover" />
            )}
            <figcaption className="flex items-center justify-between px-3 py-2 text-xs">
              <span className="truncate">{item.originalName}</span>
              <ConfirmButton
                label="Delete"
                confirmLabel="Delete file?"
                onConfirm={async () => {
                  const body = await adminRequest(`/api/admin/media/${item.id}`, { method: "DELETE" });
                  if (toast.fromApi(body, "File deleted.")) router.refresh();
                }}
              />
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
