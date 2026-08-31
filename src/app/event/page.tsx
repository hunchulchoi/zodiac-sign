import { EventWizard } from "./event-wizard";
import { isZodiacSign } from "@/features/zodiac/catalog";

type EventPageProps = {
  searchParams: Promise<{ sign?: string; spot?: string; restoreInvalid?: string }>;
};

export default async function EventPage({ searchParams }: EventPageProps) {
  const query = await searchParams;
  const initialSign = query.sign && isZodiacSign(query.sign) ? query.sign : undefined;
  const initialSpot = query.spot?.slice(0, 100);

  return (
    <main className="event-shell">
      <EventWizard
        initialSign={initialSign}
        initialSpot={initialSpot}
        restoreInvalid={query.restoreInvalid === "1"}
      />
    </main>
  );
}
