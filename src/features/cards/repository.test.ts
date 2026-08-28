import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

process.loadEnvFile(".env");

const eventId = randomUUID();
const ownerId = randomUUID();
const strangerId = randomUUID();
const participationId = randomUUID();
let db: typeof import("@/db/client").db;
let schema: typeof import("@/db/schema");
let cards: typeof import("./repository");

beforeAll(async () => {
  ({ db } = await import("@/db/client"));
  schema = await import("@/db/schema");
  cards = await import("./repository");
  await db.insert(schema.events).values({ id: eventId, slug: `card-${eventId}`, name: "Card test event", startsAt: new Date("2026-08-28T00:00:00.000Z"), endsAt: new Date("2026-08-29T00:00:00.000Z"), isActive: false, zodiacContent: [] });
  await db.insert(schema.users).values([{ id: ownerId, identityKey: `owner:${ownerId}`, provider: "test" }, { id: strangerId, identityKey: `stranger:${strangerId}`, provider: "test" }]);
  await db.insert(schema.participations).values({ id: participationId, eventId, userId: ownerId, sign: "aries", wish: "카드 테스트", status: "COMPLETED" });
});

afterAll(async () => {
  await db.delete(schema.resultCards).where(eq(schema.resultCards.participationId, participationId));
  await db.delete(schema.participations).where(eq(schema.participations.id, participationId));
  await db.delete(schema.users).where(and(eq(schema.users.id, ownerId), eq(schema.users.id, ownerId)));
  await db.delete(schema.users).where(eq(schema.users.id, strangerId));
  await db.delete(schema.events).where(eq(schema.events.id, eventId));
  await db.$client.end();
});

describe("result card repository", () => {
  it("resolves a participation only for its signed identity", async () => {
    await expect(cards.findOwnedParticipation(participationId, `owner:${ownerId}`)).resolves.toMatchObject({ participation: { id: participationId, userId: ownerId } });
    await expect(cards.findOwnedParticipation(participationId, `stranger:${strangerId}`)).resolves.toBeUndefined();
  });

  it("allows exactly one concurrent failed-card retry to claim rendering", async () => {
    await db.insert(schema.resultCards).values({ participationId, status: "FAILED", errorMessage: "previous failure" });
    const now = new Date("2026-08-28T12:00:00.000Z");
    const claims = await Promise.all(Array.from({ length: 4 }, () => cards.claimResultCardGeneration(participationId, now)));
    expect(claims.filter((claim) => claim.claimed)).toHaveLength(1);
    expect(claims.filter((claim) => claim.card.status === "PROCESSING")).toHaveLength(4);
  });

  it("recovers a processing lease at the exact five-minute threshold", async () => {
    const now = new Date("2026-08-28T12:10:00.000Z");
    await db.update(schema.resultCards).set({ status: "PROCESSING", updatedAt: new Date(now.getTime() - 5 * 60 * 1000) }).where(eq(schema.resultCards.participationId, participationId));
    await expect(cards.claimResultCardGeneration(participationId, now)).resolves.toMatchObject({ claimed: true, card: { status: "PROCESSING" } });
  });

  it("rejects a stale worker completion after a newer lease claimant finishes", async () => {
    const firstNow = new Date("2026-08-28T13:00:00.000Z");
    await db.update(schema.resultCards).set({ status: "FAILED", updatedAt: firstNow }).where(eq(schema.resultCards.participationId, participationId));
    const oldClaim = await cards.claimResultCardGeneration(participationId, firstNow);
    const newClaim = await cards.claimResultCardGeneration(participationId, new Date(firstNow.getTime() + 5 * 60 * 1000));

    expect(oldClaim.claimed).toBe(true);
    expect(newClaim.claimed).toBe(true);
    expect(newClaim.card.claimToken).not.toBe(oldClaim.card.claimToken);
    await expect(cards.markResultCardReady(newClaim.card.id, newClaim.card.claimToken, "events/new-worker.png")).resolves.toMatchObject({ objectKey: "events/new-worker.png", status: "READY" });
    await expect(cards.markResultCardFailed(oldClaim.card.id, oldClaim.card.claimToken, new Error("stale worker"))).resolves.toBeUndefined();
    await expect(cards.findResultCard(participationId)).resolves.toMatchObject({ status: "READY", objectKey: "events/new-worker.png" });
  });
});
