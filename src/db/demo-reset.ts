import { eq } from "drizzle-orm";
import { db, pool } from "./client";
import { events, participations } from "./schema";
import { EVENT_SLUG, seedDatabase } from "./seed";

type ResetOptions = {
  nodeEnv: string | undefined;
  eventSlug?: string;
};

export async function resetDemoData({ nodeEnv, eventSlug = EVENT_SLUG }: ResetOptions) {
  if (nodeEnv === "production") throw new Error("Demo reset is disabled in production");
  if (eventSlug !== EVENT_SLUG) throw new Error("Demo reset is restricted to the configured demo event");

  const deletedParticipations = await db.transaction(async (tx) => {
    const [event] = await tx.select({ id: events.id }).from(events).where(eq(events.slug, EVENT_SLUG)).limit(1);
    if (!event) return 0;
    const deleted = await tx.delete(participations).where(eq(participations.eventId, event.id)).returning({ id: participations.id });
    return deleted.length;
  });
  await seedDatabase();
  return { eventSlug: EVENT_SLUG, deletedParticipations };
}

if (process.argv[1]?.endsWith("/demo-reset.ts")) {
  resetDemoData({ nodeEnv: process.env.NODE_ENV })
    .then((result) => console.log(`Reset ${result.deletedParticipations} demo participations for ${result.eventSlug}.`))
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : "Demo reset failed.");
      process.exitCode = 1;
    })
    .finally(async () => pool.end());
}
