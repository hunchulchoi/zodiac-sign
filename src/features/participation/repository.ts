import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { consents, participations, users } from "@/db/schema";
import type { ZodiacSign } from "@/features/zodiac/catalog";

type CreateParticipationInput = {
  eventId: string;
  identityKey: string;
  provider: string;
  sign: ZodiacSign["slug"];
  wish: string;
  spot?: string;
  requiredConsent: boolean;
  optionalConsent: boolean;
  consentVersion: string;
};

export async function findParticipationByEventAndIdentity(eventId: string, identityKey: string) {
  const [participation] = await db
    .select({ participation: participations })
    .from(participations)
    .innerJoin(users, eq(participations.userId, users.id))
    .where(and(eq(participations.eventId, eventId), eq(users.identityKey, identityKey)));

  return participation?.participation;
}

export async function createOrRestoreParticipation(input: CreateParticipationInput) {
  return db.transaction(async (tx) => {
    const [insertedUser] = await tx
      .insert(users)
      .values({ identityKey: input.identityKey, provider: input.provider })
      .onConflictDoNothing({ target: users.identityKey })
      .returning();
    const [user] = insertedUser
      ? [insertedUser]
      : await tx.select().from(users).where(eq(users.identityKey, input.identityKey));

    if (!user) throw new Error("Unable to resolve the participating user.");

    const [insertedParticipation] = await tx
      .insert(participations)
      .values({
        eventId: input.eventId,
        userId: user.id,
        sign: input.sign,
        wish: input.wish,
        spot: input.spot,
      })
      .onConflictDoNothing({ target: [participations.eventId, participations.userId] })
      .returning();
    const [participation] = insertedParticipation
      ? [insertedParticipation]
      : await tx
          .select()
          .from(participations)
          .where(and(eq(participations.eventId, input.eventId), eq(participations.userId, user.id)));

    if (!participation) throw new Error("Unable to resolve the participation.");

    if (insertedParticipation) {
      await tx.insert(consents).values([
        { participationId: participation.id, type: "REQUIRED", granted: input.requiredConsent, version: input.consentVersion },
        { participationId: participation.id, type: "OPTIONAL", granted: input.optionalConsent, version: input.consentVersion },
      ]);
    }

    return { participation, created: Boolean(insertedParticipation) };
  });
}
