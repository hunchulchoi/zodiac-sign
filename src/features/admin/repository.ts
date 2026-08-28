import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { adminUsers } from "@/db/schema";
export { findCurrentEvent as findActiveEvent } from "@/features/events/repository";

export async function findActiveAdminByEmail(email: string) {
  const [admin] = await db.select().from(adminUsers).where(and(eq(adminUsers.email, email), eq(adminUsers.isActive, true))).limit(1);
  return admin;
}

export async function findActiveAdminById(id: string) {
  const [admin] = await db.select().from(adminUsers).where(and(eq(adminUsers.id, id), eq(adminUsers.isActive, true))).limit(1);
  return admin;
}
