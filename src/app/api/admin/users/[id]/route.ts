import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import { deleteAdminUser, updateAdminUser } from "@/lib/services/auth-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    const actor = await requireAdminRequest(request, "users:manage");
    const { id } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    return ok(await updateAdminUser(actor, id, body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    const actor = await requireAdminRequest(request, "users:manage");
    const { id } = await context.params;
    await deleteAdminUser(actor, id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
