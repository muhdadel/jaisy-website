import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import { listInquiries } from "@/lib/repositories/inquiry-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    return ok(await listInquiries());
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
