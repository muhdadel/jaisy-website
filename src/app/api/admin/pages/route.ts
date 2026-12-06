import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import { listPageRecords } from "@/lib/services/page-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    return ok(await listPageRecords());
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
