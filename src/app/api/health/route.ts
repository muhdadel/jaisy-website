import { ok } from "@/lib/api/response";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  let database = "disabled";

  if (env.cmsEnabled) {
    try {
      const { getPrisma } = await import("@/lib/db/prisma");
      await getPrisma().$queryRaw`SELECT 1`;
      database = "connected";
    } catch {
      database = "error";
    }
  }

  return ok({
    status: database === "error" ? "degraded" : "ok",
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
