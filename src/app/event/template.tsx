"use client";

import React, { useEffect, type ReactNode } from "react";

export default function EventTemplate({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo?.({ top: 0, left: 0, behavior: "instant" });
    document.documentElement?.scrollTo?.({ top: 0, left: 0, behavior: "instant" });
    document.body?.scrollTo?.({ top: 0, left: 0, behavior: "instant" });
    const scrollContainers = document.querySelectorAll(
      ".event-shell, .result-shell, .coupon-shell, .event-layout-shell"
    );
    scrollContainers.forEach((el) => {
      el.scrollTo?.({ top: 0, left: 0, behavior: "instant" });
    });
  }, []);

  return <div className="event-route-transition">{children}</div>;
}
