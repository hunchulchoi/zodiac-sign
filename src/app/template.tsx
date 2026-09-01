"use client";

import React, { useEffect, type ReactNode } from "react";

export default function RootTemplate({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo?.({ top: 0, left: 0, behavior: "instant" });
    document.documentElement?.scrollTo?.({ top: 0, left: 0, behavior: "instant" });
    document.body?.scrollTo?.({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return <div className="root-route-transition">{children}</div>;
}
