import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  deleteServiceRecord,
  updateServiceRecord,
} from "@/lib/services/catalog-service";
import { findServiceById } from "@/lib/repositories/service-repository";
import { ApiError } from "@/lib/api/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    const { id } = await context.params;
    const row = await findServiceById(id);
    if (!row) throw new ApiError("NOT_FOUND", "Service not found.", 404);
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
    return ok(await updateServiceRecord(id, body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { id } = await context.params;
    await deleteServiceRecord(id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
