import type { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  catalogQueries,
  createClientRecord,
  createPlatformLinkRecord,
  createWhyPointRecord,
  reorderClientRecords,
  reorderPlatformLinkRecords,
  reorderWhyPointRecords,
} from "@/lib/services/catalog-service";
import { reorderSchema } from "@/lib/validation/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Resource = "clients" | "why-points" | "platform-links";
type RouteContext = { params: Promise<{ resource: string }> };

function isResource(value: string): value is Resource {
  return value === "clients" || value === "why-points" || value === "platform-links";
}

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    const { resource } = await context.params;
    if (!isResource(resource)) {
      throw new ApiError("NOT_FOUND", "Unknown catalog resource.", 404);
    }
    if (resource === "clients") return ok(await catalogQueries.clients());
    if (resource === "why-points") return ok(await catalogQueries.whyPoints());
    return ok(await catalogQueries.platformLinks());
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const { resource } = await context.params;
    if (!isResource(resource)) {
      throw new ApiError("NOT_FOUND", "Unknown catalog resource.", 404);
    }
    const body: unknown = await request.json().catch(() => null);
    const isReorder = body && typeof body === "object" && "ids" in body;
    if (isReorder) {
      const ids = reorderSchema.parse(body).ids;
      if (resource === "clients") await reorderClientRecords(ids);
      else if (resource === "why-points") await reorderWhyPointRecords(ids);
      else await reorderPlatformLinkRecords(ids);
      return ok({ reordered: true });
    }
    if (resource === "clients") return ok(await createClientRecord(body), 201);
    if (resource === "why-points") return ok(await createWhyPointRecord(body), 201);
    return ok(await createPlatformLinkRecord(body), 201);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
