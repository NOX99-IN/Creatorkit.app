import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, profiles } from "@/db/schema";
import { ApiError, identity } from "./server";

export interface AdminActor {
  id: string;
  email: string;
  name: string;
}

/**
 * Server-side admin authorization guard.
 * Never trust client-side state, headers, or URLs.
 */
export async function requireAdmin(): Promise<AdminActor> {
  const userId = await identity();
  if (!userId) {
    throw new ApiError("Authentication required.", 401);
  }
  const [profile] = await db
    .select({
      id: profiles.id,
      email: profiles.email,
      name: profiles.name,
      role: profiles.role,
      status: profiles.status,
      isDemo: profiles.isDemo,
    })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  if (
    !profile ||
    profile.isDemo ||
    profile.status !== "active" ||
    profile.role !== "admin"
  ) {
    throw new ApiError("Admin access required.", 403);
  }

  return {
    id: profile.id,
    email: profile.email || "",
    name: profile.name,
  };
}

export async function logAudit(
  actor: AdminActor,
  action: string,
  targetType: string,
  targetId: string | null,
  detail: string,
) {
  await db.insert(auditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action,
    targetType,
    targetId,
    detail,
  });
}
