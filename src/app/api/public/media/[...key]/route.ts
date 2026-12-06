import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { LocalStorageProvider } from "@/lib/storage/local-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ key: string[] }> };

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

export async function GET(_request: Request, context: RouteContext) {
  const { key } = await context.params;
  const relative = key.join("/");
  if (!relative || relative.includes("..")) {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const storage = new LocalStorageProvider();
  const root = path.resolve(storage.getAbsolutePath("."));
  const absolute = path.resolve(storage.getAbsolutePath(relative));
  const fromRoot = path.relative(root, absolute);
  if (!fromRoot || fromRoot.startsWith("..") || path.isAbsolute(fromRoot)) {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const contentType = MIME[path.extname(absolute).toLowerCase()];
  if (!contentType) {
    return NextResponse.json({ success: false }, { status: 404 });
  }

  try {
    const body = await readFile(absolute);
    return new NextResponse(body, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ success: false }, { status: 404 });
  }
}
