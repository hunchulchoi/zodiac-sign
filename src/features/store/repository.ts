import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { stores } from "@/db/schema";

export async function findActiveStoreBySlug(slug: string) {
  const [store] = await db.select().from(stores).where(eq(stores.slug, slug));
  return store?.isActive ? store : undefined;
}
