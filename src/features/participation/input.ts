import { z } from "zod";
import { isZodiacSign } from "@/features/zodiac/catalog";

const optionalSpot = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().max(100, "방문 장소는 100자 이하로 입력해 주세요.").optional(),
);

export const participationInputSchema = z.object({
  sign: z.string().refine(isZodiacSign, "별자리를 선택해 주세요."),
  wish: z.string().trim().min(1, "소원을 입력해 주세요.").max(40, "소원은 40자 이하로 입력해 주세요."),
  spot: optionalSpot,
  requiredConsent: z.literal(true, { error: "필수 동의가 필요합니다." }),
  optionalConsent: z.literal(false, { error: "선택 동의는 현재 수집하지 않습니다." }),
});

export type ParticipationInput = z.infer<typeof participationInputSchema>;
