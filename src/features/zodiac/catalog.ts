export type ZodiacSign = {
  slug:
    | "aries"
    | "taurus"
    | "gemini"
    | "cancer"
    | "leo"
    | "virgo"
    | "libra"
    | "scorpio"
    | "sagittarius"
    | "capricorn"
    | "aquarius"
    | "pisces";
  koreanName: string;
  dateRange: string;
  fortune: string;
  accentColor: string;
  icon: { x: number; y: number };
};

export const ZODIAC_SIGNS: readonly ZodiacSign[] = [
  { slug: "aries", koreanName: "양자리", dateRange: "3월 21일–4월 19일", fortune: "새로운 시작에 용기를 더해 보세요.", accentColor: "#F97316", icon: { x: 0, y: 0 } },
  { slug: "taurus", koreanName: "황소자리", dateRange: "4월 20일–5월 20일", fortune: "천천히 쌓은 마음이 빛을 발합니다.", accentColor: "#84CC16", icon: { x: 1, y: 0 } },
  { slug: "gemini", koreanName: "쌍둥이자리", dateRange: "5월 21일–6월 21일", fortune: "반가운 대화가 행운의 문을 엽니다.", accentColor: "#38BDF8", icon: { x: 2, y: 0 } },
  { slug: "cancer", koreanName: "게자리", dateRange: "6월 22일–7월 22일", fortune: "소중한 사람의 응원이 힘이 됩니다.", accentColor: "#A78BFA", icon: { x: 3, y: 0 } },
  { slug: "leo", koreanName: "사자자리", dateRange: "7월 23일–8월 22일", fortune: "당신의 자신감이 주변을 밝힙니다.", accentColor: "#FBBF24", icon: { x: 0, y: 1 } },
  { slug: "virgo", koreanName: "처녀자리", dateRange: "8월 23일–9월 22일", fortune: "작은 정성이 큰 변화를 만듭니다.", accentColor: "#34D399", icon: { x: 1, y: 1 } },
  { slug: "libra", koreanName: "천칭자리", dateRange: "9월 23일–10월 22일", fortune: "균형 잡힌 선택이 답을 보여 줍니다.", accentColor: "#F472B6", icon: { x: 2, y: 1 } },
  { slug: "scorpio", koreanName: "전갈자리", dateRange: "10월 23일–11월 21일", fortune: "깊은 집중이 원하는 결과를 부릅니다.", accentColor: "#EF4444", icon: { x: 3, y: 1 } },
  { slug: "sagittarius", koreanName: "사수자리", dateRange: "11월 22일–12월 21일", fortune: "설레는 모험이 새로운 인연을 데려옵니다.", accentColor: "#60A5FA", icon: { x: 0, y: 2 } },
  { slug: "capricorn", koreanName: "염소자리", dateRange: "12월 22일–1월 19일", fortune: "꾸준한 걸음이 가장 멀리 나아갑니다.", accentColor: "#A3A3A3", icon: { x: 1, y: 2 } },
  { slug: "aquarius", koreanName: "물병자리", dateRange: "1월 20일–2월 18일", fortune: "독창적인 생각이 반짝이는 하루를 만듭니다.", accentColor: "#22D3EE", icon: { x: 2, y: 2 } },
  { slug: "pisces", koreanName: "물고기자리", dateRange: "2월 19일–3월 20일", fortune: "따뜻한 직감이 좋은 방향을 알려 줍니다.", accentColor: "#818CF8", icon: { x: 3, y: 2 } },
];

export function isZodiacSign(value: string): value is ZodiacSign["slug"] {
  return ZODIAC_SIGNS.some((sign) => sign.slug === value);
}
