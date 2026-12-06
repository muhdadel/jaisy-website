import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  deleteSectionRecord,
  duplicateSectionRecord,
  publishSectionRecord,
  reorderSectionRecords,
  saveSectionRecord,
} from "@/lib/services/page-service";
import { reorderSchema } from "@/lib/validation/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string; sectionId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { id, sectionId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    if (body && typeof body === "object" && "action" in body) {
      const action = (body as { action?: string }).action;
      if (action === "publish") return ok(await publishSectionRecord(id, sectionId));
      if (action === "duplicate") return ok(await duplicateSectionRecord(id, sectionId), 201);
    }
    if (body && typeof body === "object" && "ids" in body) {
      await reorderSectionRecords(id, reorderSchema.parse(body).ids);
      return ok({ reordered: true });
    }
    return ok(await saveSectionRecord(id, sectionId, body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { id, sectionId } = await context.params;
    await deleteSectionRecord(id, sectionId);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
