import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  listMediaLibrary,
  uploadMediaFiles,
} from "@/lib/services/media-service";
import { mediaListQuerySchema } from "@/lib/validation/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    const url = new URL(request.url);
    const query = mediaListQuerySchema.parse({
      q: url.searchParams.get("q") ?? undefined,
      kind: url.searchParams.get("kind") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
    });
    return ok(await listMediaLibrary(query));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "media:write");
    const form = await request.formData();
    const files = form
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File);
    const single = form.get("file");
    if (single instanceof File) files.push(single);
    return ok(await uploadMediaFiles(files), 201);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
