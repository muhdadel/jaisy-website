import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  getSettingsRecord,
  updateSettingsRecord,
} from "@/lib/services/settings-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    return ok(await getSettingsRecord());
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function PATCH(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "settings:write");
    const body: unknown = await request.json().catch(() => null);
    return ok(await updateSettingsRecord(body));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
