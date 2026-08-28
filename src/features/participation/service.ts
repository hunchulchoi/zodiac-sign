import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { events } from "@/db/schema";
import type { Identity } from "@/features/identity/demo-session";
import type { ZodiacSign } from "@/features/zodiac/catalog";
import { participationInputSchema, type ParticipationInput } from "./input";
import { createOrRestoreParticipation as createOrRestoreInRepository } from "./repository";

const CONSENT_VERSION = "2026-01";

export async function createOrRestoreParticipation(input: ParticipationInput, identity: Identity) {
  const validated = participationInputSchema.parse(input);
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.isActive, true))
    .orderBy(desc(events.startsAt))
    .limit(1);

  if (!event) throw new Error("진행 중인 이벤트를 찾을 수 없습니다.");

  return createOrRestoreInRepository({
    eventId: event.id,
    identityKey: identity.identityKey,
    provider: identity.provider,
    sign: validated.sign as ZodiacSign["slug"],
    wish: validated.wish,
    spot: validated.spot,
    requiredConsent: validated.requiredConsent,
    optionalConsent: validated.optionalConsent,
    consentVersion: CONSENT_VERSION,
  });
}
