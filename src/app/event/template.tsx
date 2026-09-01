"use client";

import React, { type ReactNode } from "react";

export default function EventTemplate({ children }: { children: ReactNode }) {
  return <div className="event-route-transition">{children}</div>;
}
