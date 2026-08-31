import { db } from "@/db/client";
import { eventPageViews } from "@/db/schema";

export async function recordEventPageView(input: { eventId: string; sign?: string; spot?: string }) {
  await db.insert(eventPageViews).values(input);
}
