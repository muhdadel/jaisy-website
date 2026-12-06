import type { NextRequest } from "next/server";
import { getClientIp } from "@/lib/api/rate-limit";
import { handleApiError, ok } from "@/lib/api/response";
import { assertCmsEnabled, assertSameOrigin, parseJson } from "@/lib/api/admin";
import { getCurrentActor } from "@/lib/auth/session";
import { login, logout } from "@/lib/services/auth-service";
import { loginSchema } from "@/lib/validation/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    assertCmsEnabled();
    assertSameOrigin(request);
    const input = await parseJson(request, loginSchema);
    const actor = await login(input, {
      ip: getClientIp(request.headers),
      userAgent: request.headers.get("user-agent"),
    });
    return ok({
      id: actor.id,
      email: actor.email,
      name: actor.name,
      role: actor.role,
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: NextRequest) {
  const requestId = crypto.randomUUID();
  try {
    assertSameOrigin(request);
    await logout();
    return ok({ signedOut: true });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function GET() {
  const requestId = crypto.randomUUID();
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return ok({ user: null });
    }
    return ok({
      user: {
        id: actor.id,
        email: actor.email,
        name: actor.name,
        role: actor.role,
      },
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
