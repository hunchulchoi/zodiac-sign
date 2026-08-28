import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { findActiveStoreBySlug } from "@/features/store/repository";
import { readStoreSession, STORE_SESSION_COOKIE } from "@/features/store/session";
import { StoreConsole } from "./store-console";

export const dynamic = "force-dynamic";

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await findActiveStoreBySlug(slug);
  if (!store) notFound();
  const session = await readStoreSession((await cookies()).get(STORE_SESSION_COOKIE)?.value, slug);
  return <main className="store-shell"><StoreConsole slug={slug} storeName={store.name} authenticated={Boolean(session)} /></main>;
}
