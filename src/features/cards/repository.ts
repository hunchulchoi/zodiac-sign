import { and, eq, lte } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db/client";
import { events, participations, resultCards, users } from "@/db/schema";

export const CARD_PROCESSING_LEASE_MS = 5 * 60 * 1000;
export type ResultCard = typeof resultCards.$inferSelect;

export async function findOwnedParticipation(participationId: string, identityKey: string) {
  const [participation] = await db
    .select({ participation: participations, event: events })
    .from(participations)
    .innerJoin(users, eq(participations.userId, users.id))
    .innerJoin(events, eq(participations.eventId, events.id))
    .where(and(eq(participations.id, participationId), eq(users.identityKey, identityKey)));
  return participation;
}

export async function findResultCard(participationId: string) {
  const [card] = await db.select().from(resultCards).where(eq(resultCards.participationId, participationId));
  return card;
}

async function latestClaim(participationId: string) {
  const card = await findResultCard(participationId);
  if (!card) throw new Error("Result card state was not created.");
  return { card, claimed: false };
}

/** Atomically claims rendering or returns the row already owned by another request. */
export async function claimResultCardGeneration(participationId: string, now = new Date()): Promise<{ card: ResultCard; claimed: boolean }> {
  let card = await findResultCard(participationId);
  if (!card) {
    const [created] = await db.insert(resultCards).values({ participationId, status: "PROCESSING", claimToken: randomUUID(), updatedAt: now }).onConflictDoNothing({ target: resultCards.participationId }).returning();
    if (created) return { card: created, claimed: true };
    return latestClaim(participationId);
  }

  if (card.status === "READY") return { card, claimed: false };
  const staleAt = new Date(now.getTime() - CARD_PROCESSING_LEASE_MS);
  const canRecover = card.status === "PROCESSING" && card.updatedAt <= staleAt;
  if (card.status !== "FAILED" && !canRecover) return { card, claimed: false };

  const condition = card.status === "FAILED"
    ? and(eq(resultCards.id, card.id), eq(resultCards.status, "FAILED"))
    : and(eq(resultCards.id, card.id), eq(resultCards.status, "PROCESSING"), lte(resultCards.updatedAt, staleAt));
  const [claimed] = await db.update(resultCards).set({ status: "PROCESSING", claimToken: randomUUID(), errorMessage: null, updatedAt: now }).where(condition).returning();
  if (claimed) return { card: claimed, claimed: true };
  return latestClaim(participationId);
}

export async function markResultCardReady(cardId: string, claimToken: string, objectKey: string) {
  const [card] = await db.update(resultCards).set({ status: "READY", objectKey, errorMessage: null, updatedAt: new Date() }).where(and(eq(resultCards.id, cardId), eq(resultCards.status, "PROCESSING"), eq(resultCards.claimToken, claimToken))).returning();
  return card;
}

export async function markResultCardFailed(cardId: string, claimToken: string, error: unknown) {
  const message = error instanceof Error ? error.message.slice(0, 2000) : "Card rendering failed.";
  const [card] = await db.update(resultCards).set({ status: "FAILED", errorMessage: message, updatedAt: new Date() }).where(and(eq(resultCards.id, cardId), eq(resultCards.status, "PROCESSING"), eq(resultCards.claimToken, claimToken))).returning();
  return card;
}
