import type { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  deleteIndustryRecord,
  updateIndustryRecord,
} from "@/lib/services/catalog-service";
import { findIndustryById } from "@/lib/repositories/industry-repository";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    const { id } = await context.params;
    const row = await findIndustryById(id);
    if (!row) throw new ApiError("NOT_FOUND", "Industry not found.", 404);
    return ok(row);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { id } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    return ok(await updateIndustryRecord(id, body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

const deleteQuery = z.object({
  reassignToId: z.string().min(1).optional(),
  detach: z.enum(["true", "false"]).optional(),
});

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { id } = await context.params;
    const url = new URL(request.url);
    const query = deleteQuery.parse({
      reassignToId: url.searchParams.get("reassignToId") ?? undefined,
      detach: url.searchParams.get("detach") ?? undefined,
    });
    await deleteIndustryRecord(id, {
      reassignToId: query.reassignToId,
      detach: query.detach === "true",
    });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
