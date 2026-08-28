import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { events, participations, resultCards } from "@/db/schema";
import { ZODIAC_SIGNS } from "@/features/zodiac/catalog";
import { renderResultCard } from "./render";
import { resultCardObjectKey, uploadResultCard } from "./storage";

export type ResultCard = typeof resultCards.$inferSelect;

async function findResultCard(participationId: string) {
  const [card] = await db.select().from(resultCards).where(eq(resultCards.participationId, participationId));
  return card;
}

async function setFailed(participationId: string, error: unknown) {
  const message = error instanceof Error ? error.message.slice(0, 2000) : "카드를 생성하지 못했습니다.";
  await db.update(resultCards).set({ status: "FAILED", errorMessage: message, updatedAt: new Date() }).where(eq(resultCards.participationId, participationId));
  const failed = await findResultCard(participationId);
  if (!failed) throw new Error("카드 생성 상태를 저장하지 못했습니다.");
  return failed;
}

export async function ensureResultCard(participationId: string): Promise<ResultCard> {
  let card = await findResultCard(participationId);
  if (card?.status === "READY") return card;
  if (card?.status === "PROCESSING") return card;

  if (card) {
    await db.update(resultCards).set({ status: "PROCESSING", errorMessage: null, updatedAt: new Date() }).where(eq(resultCards.id, card.id));
  } else {
    const [created] = await db.insert(resultCards).values({ participationId, status: "PROCESSING" }).onConflictDoNothing({ target: resultCards.participationId }).returning();
    if (!created) {
      const inFlight = await findResultCard(participationId);
      if (inFlight) return inFlight;
    }
  }
  card = await findResultCard(participationId);
  if (!card) throw new Error("카드 생성 상태를 시작하지 못했습니다.");

  try {
    const [source] = await db
      .select({ participation: participations, event: events })
      .from(participations)
      .innerJoin(events, eq(participations.eventId, events.id))
      .where(eq(participations.id, participationId));
    if (!source) throw new Error("참여 정보를 찾을 수 없습니다.");
    const sign = ZODIAC_SIGNS.find((item) => item.slug === source.participation.sign);
    if (!sign) throw new Error("별자리 정보를 찾을 수 없습니다.");

    const objectKey = resultCardObjectKey(source.event.id, participationId);
    const image = await renderResultCard({ signName: sign.koreanName, wish: source.participation.wish, fortune: sign.fortune, accentColor: sign.accentColor });
    const publicUrl = await uploadResultCard(objectKey, image);
    const [ready] = await db.update(resultCards).set({ status: "READY", objectKey, publicUrl, errorMessage: null, updatedAt: new Date() }).where(eq(resultCards.id, card.id)).returning();
    if (!ready) throw new Error("카드 준비 상태를 저장하지 못했습니다.");
    return ready;
  } catch (error) {
    return setFailed(participationId, error);
  }
}
