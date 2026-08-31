"use client";

import React, { useEffect, useRef } from "react";

export function EventVisitTracker({ sign, spot }: { sign?: string; spot?: string }) {
  const recorded = useRef(false);

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    void fetch("/api/event/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sign, spot }),
      keepalive: true,
    }).catch(() => undefined);
  }, [sign, spot]);

  return null;
}
