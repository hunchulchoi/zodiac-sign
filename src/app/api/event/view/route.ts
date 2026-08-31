import { z } from "zod";
import { findCurrentEvent } from "@/features/events/repository";
import { recordEventPageView } from "@/features/visits/repository";
import { isZodiacSign } from "@/features/zodiac/catalog";

const input = z.object({
  sign: z.string().refine(isZodiacSign).optional(),
  spot: z.string().trim().min(1).max(100).optional(),
});

export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) return Response.json({ message: "접속 정보를 확인해 주세요." }, { status: 400 });

  try {
    const event = await findCurrentEvent();
    if (event) await recordEventPageView({ eventId: event.id, ...parsed.data });
  } catch (error) {
    console.error("Failed to record event page view", error);
  }
  return new Response(null, { status: 204 });
}
