import bcrypt from "bcryptjs";
import { db, pool } from "./client";
import { adminUsers, events, stores } from "./schema";
import { ZODIAC_SIGNS } from "@/features/zodiac/catalog";

process.loadEnvFile(".env");

export const EVENT_SLUG = "zodiac-starlight-2026";

function requiredSeedEnvironment(name: "DEMO_STORE_PIN" | "DEMO_ADMIN_PASSWORD") {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set before running db:seed.`);
  return value;
}

export async function seedDatabase() {
  const storePin = requiredSeedEnvironment("DEMO_STORE_PIN");
  const adminPassword = requiredSeedEnvironment("DEMO_ADMIN_PASSWORD");
  const [storePinHash, adminPasswordHash] = await Promise.all([
    bcrypt.hash(storePin, 12),
    bcrypt.hash(adminPassword, 12),
  ]);

  await db.transaction(async (tx) => {
    await tx
      .insert(events)
      .values({
        slug: EVENT_SLUG,
        name: "별빛 정원 별자리 이벤트",
        startsAt: new Date("2026-08-01T00:00:00.000Z"),
        endsAt: new Date("2026-12-31T14:59:59.999Z"),
        isActive: true,
        zodiacContent: ZODIAC_SIGNS,
      })
      .onConflictDoNothing({ target: events.slug });

    for (const store of [
      { slug: "seoul-garden", name: "서울 별빛정원점" },
      { slug: "busan-harbor", name: "부산 항구점" },
      { slug: "jeju-night", name: "제주 밤하늘점" },
    ]) {
      await tx
        .insert(stores)
        .values({ ...store, pinHash: storePinHash })
        .onConflictDoUpdate({ target: stores.slug, set: { name: store.name, pinHash: storePinHash, updatedAt: new Date() } });
    }

    await tx
      .insert(adminUsers)
      .values({ email: "admin@zodiac-event.local", passwordHash: adminPasswordHash })
      .onConflictDoUpdate({ target: adminUsers.email, set: { passwordHash: adminPasswordHash, updatedAt: new Date() } });
  });
}

if (process.argv[1]?.endsWith("/seed.ts")) {
  seedDatabase()
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
