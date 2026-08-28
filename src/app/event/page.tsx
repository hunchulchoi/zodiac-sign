import { cookies } from "next/headers";
import { EventWizard } from "./event-wizard";
import { hasIdentitySession, IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { isZodiacSign } from "@/features/zodiac/catalog";

type EventPageProps = {
  searchParams: Promise<{ sign?: string; spot?: string; authError?: string }>;
};

export default async function EventPage({ searchParams }: EventPageProps) {
  const query = await searchParams;
  const initialSign = query.sign && isZodiacSign(query.sign) ? query.sign : undefined;
  const initialSpot = query.spot?.slice(0, 100);
  const authenticated = await hasIdentitySession((await cookies()).get(IDENTITY_SESSION_COOKIE)?.value);

  return (
    <main className="event-shell">
      <EventWizard
        initialSign={initialSign}
        initialSpot={initialSpot}
        authenticated={authenticated}
        authError={query.authError}
      />
    </main>
  );
}
