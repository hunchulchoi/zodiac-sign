"use client";

import React, { type ReactNode } from "react";

export default function RootTemplate({ children }: { children: ReactNode }) {
  return <div className="root-route-transition">{children}</div>;
}
