import type { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  deleteClientRecord,
  deletePlatformLinkRecord,
  deleteWhyPointRecord,
  updateClientRecord,
  updatePlatformLinkRecord,
  updateWhyPointRecord,
} from "@/lib/services/catalog-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Resource = "clients" | "why-points" | "platform-links";
type RouteContext = { params: Promise<{ resource: string; id: string }> };

function isResource(value: string): value is Resource {
  return value === "clients" || value === "why-points" || value === "platform-links";
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { resource, id } = await context.params;
    if (!isResource(resource)) {
      throw new ApiError("NOT_FOUND", "Unknown catalog resource.", 404);
    }
    const body: unknown = await request.json().catch(() => null);
    if (resource === "clients") return ok(await updateClientRecord(id, body));
    if (resource === "why-points") return ok(await updateWhyPointRecord(id, body));
    return ok(await updatePlatformLinkRecord(id, body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { resource, id } = await context.params;
    if (!isResource(resource)) {
      throw new ApiError("NOT_FOUND", "Unknown catalog resource.", 404);
    }
    if (resource === "clients") await deleteClientRecord(id);
    else if (resource === "why-points") await deleteWhyPointRecord(id);
    else await deletePlatformLinkRecord(id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
