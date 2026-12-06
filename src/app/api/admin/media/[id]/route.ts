import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  deleteMedia,
  getMediaUsage,
  replaceMediaFile,
  updateMedia,
} from "@/lib/services/media-service";
import { findMediaById } from "@/lib/repositories/media-repository";
import { ApiError } from "@/lib/api/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    const { id } = await context.params;
    const media = await findMediaById(id);
    if (!media) throw new ApiError("NOT_FOUND", "Media file not found.", 404);
    const usages = await getMediaUsage(id);
    return ok({ ...media, usages });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "media:write");
    const { id } = await context.params;
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        throw new ApiError("VALIDATION_ERROR", "Choose a replacement file.", 422);
      }
      return ok(await replaceMediaFile(id, file));
    }
    const body: unknown = await request.json().catch(() => null);
    return ok(await updateMedia(id, body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "media:write");
    const { id } = await context.params;
    await deleteMedia(id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
