import { getPrisma } from "@/lib/db/prisma";

export async function recordLoginAttempt(data: {
  email: string;
  ip: string;
  success: boolean;
}): Promise<void> {
  await getPrisma().loginAttempt.create({
    data: {
      email: data.email.toLowerCase(),
      ip: data.ip,
      success: data.success,
    },
  });
}

/**
 * Failures for this email from this IP, and failures from this IP across all
 * emails. Keying on the pair stops a stranger from locking a real admin out.
 */
export async function countRecentFailedLogins(input: {
  email: string;
  ip: string;
  since: Date;
}): Promise<{ forPair: number; forIp: number }> {
  const base = { success: false, createdAt: { gte: input.since }, ip: input.ip };
  const [forPair, forIp] = await Promise.all([
    getPrisma().loginAttempt.count({
      where: { ...base, email: input.email.toLowerCase() },
    }),
    getPrisma().loginAttempt.count({ where: base }),
  ]);
  return { forPair, forIp };
}
