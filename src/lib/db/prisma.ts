import { AsyncLocalStorage } from "node:async_hooks";
import { PrismaClient, type Prisma } from "@prisma/client";
import { env } from "@/lib/env";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const transactionScope = new AsyncLocalStorage<Prisma.TransactionClient>();

export function getPrisma(): PrismaClient {
  if (!env.cmsEnabled) {
    throw new Error("CMS is not enabled. Set DATABASE_URL to use the database.");
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }

  return globalForPrisma.prisma;
}

/** The active transaction client inside `withTransaction`, otherwise the shared client. */
export function getDb(): Prisma.TransactionClient {
  return transactionScope.getStore() ?? getPrisma();
}

/**
 * Runs `work` in one database transaction. Repository calls made through
 * `getDb()` inside it join that transaction; nested calls reuse the outer one.
 */
export async function withTransaction<T>(work: () => Promise<T>): Promise<T> {
  if (transactionScope.getStore()) return work();
  return getPrisma().$transaction(
    (tx) => transactionScope.run(tx, work),
    { timeout: 15_000 },
  );
}

export async function disconnectPrisma(): Promise<void> {
  if (!globalForPrisma.prisma) return;
  await globalForPrisma.prisma.$disconnect();
  globalForPrisma.prisma = undefined;
}
