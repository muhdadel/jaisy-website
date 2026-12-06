import type { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAdminRequest } from "@/lib/api/admin";
import {
  createAdminUser,
  listAdminUsers,
} from "@/lib/services/auth-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    const actor = await requireAdminRequest(request, "users:manage");
    return ok(await listAdminUsers(actor));
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    const actor = await requireAdminRequest(request, "users:manage");
    const body: unknown = await request.json().catch(() => null);
    return ok(await createAdminUser(actor, body), 201);
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
