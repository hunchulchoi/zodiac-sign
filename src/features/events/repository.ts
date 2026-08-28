import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { events } from "@/db/schema";

export async function findCurrentEvent() {
  const [event] = await db.select().from(events).where(eq(events.isActive, true)).orderBy(desc(events.startsAt)).limit(1);
  return event;
}
