import type { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  findInquiryById,
  updateInquiry,
} from "@/lib/repositories/inquiry-repository";
import { inquiryUpdateSchema } from "@/lib/validation/cms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    const { id } = await context.params;
    const row = await findInquiryById(id);
    if (!row) throw new ApiError("NOT_FOUND", "Inquiry not found.", 404);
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
    const existing = await findInquiryById(id);
    if (!existing) throw new ApiError("NOT_FOUND", "Inquiry not found.", 404);
    const body: unknown = await request.json().catch(() => null);
    const input = inquiryUpdateSchema.parse(body);
    const statusMap = {
      NEW: "New",
      IN_PROGRESS: "In Progress",
      CLOSED: "Closed",
    } as const;
    return ok(
      await updateInquiry(id, {
        status: input.status ? statusMap[input.status] : undefined,
        notes: input.notes,
      }),
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
