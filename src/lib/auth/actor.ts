import type { UserRole } from "@prisma/client";

export interface AdminActor {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  sessionId: string;
}
