import type { Session } from "@prisma/client";
import { getDb } from "@/lib/db/prisma";

export async function createSession(data: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  ip: string | null;
  userAgent: string | null;
}): Promise<Session> {
  return getDb().session.create({ data });
}

export async function findSessionByTokenHash(tokenHash: string) {
  return getDb().session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
}

export async function deleteSession(id: string): Promise<void> {
  await getDb().session.delete({ where: { id } }).catch(() => undefined);
}

export async function deleteSessionsForUser(
  userId: string,
  exceptSessionId?: string,
): Promise<void> {
  await getDb().session.deleteMany({
    where: { userId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
  });
}

/** Deletes all but the newest `keep` sessions for a user. */
export async function pruneUserSessions(userId: string, keep: number): Promise<void> {
  const stale = await getDb().session.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    skip: keep,
    select: { id: true },
  });
  if (stale.length === 0) return;
  await getDb().session.deleteMany({ where: { id: { in: stale.map((row) => row.id) } } });
}

export async function deleteExpiredSessions(now = new Date()): Promise<number> {
  const result = await getDb().session.deleteMany({
    where: { expiresAt: { lt: now } },
  });
  return result.count;
}
