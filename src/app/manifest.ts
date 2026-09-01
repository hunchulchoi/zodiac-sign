import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "별자리 이벤트",
    short_name: "별자리이벤트",
    description: "나의 별자리로 오늘의 행운을 확인해 보세요.",
    start_url: "/event",
    display: "standalone",
    background_color: "#10152f",
    theme_color: "#10152f",
    icons: [
      {
        src: "/star-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
