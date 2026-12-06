import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  getPageRecord,
  publishPageRecord,
  unpublishPageRecord,
  updatePageRecord,
} from "@/lib/services/page-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    const { id } = await context.params;
    return ok(await getPageRecord(id));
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
    if (body && typeof body === "object" && "action" in body) {
      const action = (body as { action?: string }).action;
      if (action === "publish") return ok(await publishPageRecord(id));
      if (action === "unpublish") return ok(await unpublishPageRecord(id));
    }
    return ok(await updatePageRecord(id, body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
