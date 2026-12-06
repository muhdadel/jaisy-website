import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  catalogQueries,
  createIndustryRecord,
  reorderIndustryRecords,
} from "@/lib/services/catalog-service";
import { reorderSchema } from "@/lib/validation/shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:read");
    return ok(await catalogQueries.industries());
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    await requireAdminRequest(request, "content:write");
    const body: unknown = await request.json().catch(() => null);
    if (body && typeof body === "object" && "ids" in body) {
      await reorderIndustryRecords(reorderSchema.parse(body).ids);
      return ok({ reordered: true });
    }
    return ok(await createIndustryRecord(body), 201);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
