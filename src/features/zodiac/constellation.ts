import type { ZodiacSign } from "./catalog";

export type ConstellationArt = {
  path: string;
  stars: readonly (readonly [number, number])[];
};

export const CONSTELLATION_ART: Record<ZodiacSign["slug"], ConstellationArt> = {
  aries: { path: "M5 34 L13 17 L23 25 L31 9 L43 19", stars: [[5, 34], [23, 25], [43, 19]] },
  taurus: { path: "M5 14 L15 24 L24 12 L33 24 L43 14", stars: [[5, 14], [24, 12], [43, 14]] },
  gemini: { path: "M8 11 L17 18 L13 36 M17 18 L32 14 L39 31 M13 36 L28 33", stars: [[8, 11], [32, 14], [28, 33]] },
  cancer: { path: "M6 27 L15 16 L27 20 L39 11 M27 20 L34 35 L43 29", stars: [[6, 27], [27, 20], [43, 29]] },
  leo: { path: "M6 32 L15 22 L23 27 L29 12 L42 18 L37 35", stars: [[6, 32], [29, 12], [37, 35]] },
  virgo: { path: "M6 13 L14 25 L23 17 L31 30 L42 20 M31 30 L38 38", stars: [[6, 13], [31, 30], [38, 38]] },
  libra: { path: "M5 29 L14 18 L24 24 L34 14 L43 27 M14 36 L35 36", stars: [[5, 29], [34, 14], [35, 36]] },
  scorpio: { path: "M6 16 L13 29 L23 20 L31 33 L42 13 M31 33 L43 36", stars: [[6, 16], [31, 33], [43, 36]] },
  sagittarius: { path: "M7 36 L18 27 L27 31 L41 10 M30 10 L41 10 L41 21", stars: [[7, 36], [27, 31], [41, 10]] },
  capricorn: { path: "M5 20 L15 12 L22 28 L31 17 L42 25 M22 28 L32 37", stars: [[5, 20], [22, 28], [32, 37]] },
  aquarius: { path: "M5 18 L13 12 L21 20 L29 14 L37 22 L44 16 M7 32 L17 27 L27 34 L39 29", stars: [[5, 18], [29, 14], [39, 29]] },
  pisces: { path: "M6 13 L16 20 L24 12 L32 21 L42 14 M16 20 L14 35 L32 21 L35 36", stars: [[6, 13], [24, 12], [35, 36]] },
};
