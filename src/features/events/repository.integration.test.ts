import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { events } from "@/db/schema";

const ids = [randomUUID(), randomUUID()];

beforeAll(async () => {
  await db.insert(events).values([
    { id: ids[0], slug: `current-old-${ids[0]}`, name: "Old active", startsAt: new Date("2027-01-01T00:00:00Z"), endsAt: new Date("2027-01-31T00:00:00Z"), isActive: true, zodiacContent: [] },
    { id: ids[1], slug: `current-new-${ids[1]}`, name: "New active", startsAt: new Date("2027-02-01T00:00:00Z"), endsAt: new Date("2027-02-28T00:00:00Z"), isActive: true, zodiacContent: [] },
  ]);
});

afterAll(async () => {
  await db.delete(events).where(inArray(events.id, ids));
});

describe("current event", () => {
  it("consistently selects the latest active event", async () => {
    const { findCurrentEvent } = await import("./repository");
    await expect(findCurrentEvent()).resolves.toMatchObject({ id: ids[1] });
  });
});
