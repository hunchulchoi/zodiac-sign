import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { adminUsers, events } from "@/db/schema";

export async function findActiveAdminByEmail(email: string) {
  const [admin] = await db.select().from(adminUsers).where(and(eq(adminUsers.email, email), eq(adminUsers.isActive, true))).limit(1);
  return admin;
}

export async function findActiveAdminById(id: string) {
  const [admin] = await db.select().from(adminUsers).where(and(eq(adminUsers.id, id), eq(adminUsers.isActive, true))).limit(1);
  return admin;
}

export async function findActiveEvent() {
  const [event] = await db.select().from(events).where(eq(events.isActive, true)).orderBy(events.startsAt).limit(1);
  return event;
}
