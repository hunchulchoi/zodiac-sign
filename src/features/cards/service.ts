import { ZODIAC_SIGNS } from "@/features/zodiac/catalog";
import { renderResultCard } from "./render";
import { claimResultCardGeneration, findOwnedParticipation, findResultCard, markResultCardFailed, markResultCardReady, type ResultCard } from "./repository";
import { downloadResultCard, resultCardObjectKey, uploadResultCard } from "./storage";

export { type ResultCard } from "./repository";

export class ResultCardAccessError extends Error {}

async function ownedParticipation(participationId: string, identityKey: string) {
  const source = await findOwnedParticipation(participationId, identityKey);
  if (!source) throw new ResultCardAccessError("Result card is unavailable.");
  return source;
}

export async function ensureResultCard(participationId: string, identityKey: string): Promise<ResultCard> {
  const source = await ownedParticipation(participationId, identityKey);
  const claim = await claimResultCardGeneration(participationId);
  if (!claim.claimed) return claim.card;

  try {
    const sign = ZODIAC_SIGNS.find((item) => item.slug === source.participation.sign);
    if (!sign) throw new Error("별자리 정보를 찾을 수 없습니다.");

    // Each lease writes a distinct object so a pre-timeout worker cannot
    // overwrite bytes after a newer claimant has become READY.
    const objectKey = resultCardObjectKey(source.event.id, participationId, claim.card.claimToken);
    const image = await renderResultCard({ signSlug: sign.slug, signName: sign.koreanName, participatedAt: source.participation.createdAt, wish: source.participation.wish, fortune: sign.fortune, accentColor: sign.accentColor });
    await uploadResultCard(objectKey, image);
    const ready = await markResultCardReady(claim.card.id, claim.card.claimToken, objectKey);
    if (!ready) throw new Error("카드 준비 상태를 저장하지 못했습니다.");
    return ready;
  } catch (error) {
    return (await markResultCardFailed(claim.card.id, claim.card.claimToken, error)) ?? claim.card;
  }
}

export async function getOwnedResultCardImage(participationId: string, identityKey: string) {
  await ownedParticipation(participationId, identityKey);
  const card = await findResultCard(participationId);
  if (!card || card.status !== "READY" || !card.objectKey) throw new ResultCardAccessError("Result card is unavailable.");
  return downloadResultCard(card.objectKey);
}
