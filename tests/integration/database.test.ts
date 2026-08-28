import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

process.loadEnvFile(".env");

const eventId = randomUUID();
const userId = randomUUID();
const participationId = randomUUID();

let db: typeof import("../../src/db/client").db;
let schema: typeof import("../../src/db/schema");

beforeAll(async () => {
  ({ db } = await import("../../src/db/client"));
  schema = await import("../../src/db/schema");
});

afterAll(async () => {
  if (!db || !schema) return;

  await db.delete(schema.participations).where(eq(schema.participations.id, participationId));
  await db.delete(schema.users).where(eq(schema.users.id, userId));
  await db.delete(schema.events).where(eq(schema.events.id, eventId));
  await db.$client.end();
});

describe("database constraints", () => {
  it("rejects a second participation for the same event and identity", async () => {
    await db.insert(schema.events).values({
      id: eventId,
      slug: `constraint-${eventId}`,
      name: "Constraint test event",
      startsAt: new Date("2026-08-28T00:00:00.000Z"),
      endsAt: new Date("2026-08-29T00:00:00.000Z"),
      isActive: false,
      zodiacContent: [],
    });
    await db.insert(schema.users).values({
      id: userId,
      identityKey: `test:${userId}`,
      provider: "test",
    });
    await db.insert(schema.participations).values({
      id: participationId,
      eventId,
      userId,
      sign: "aries",
      wish: "Test wish",
      status: "COMPLETED",
    });

    await expect(
      db.insert(schema.participations).values({
        id: randomUUID(),
        eventId,
        userId,
        sign: "aries",
        wish: "Duplicate test wish",
        status: "COMPLETED",
      }),
    ).rejects.toThrow();
  });
});
