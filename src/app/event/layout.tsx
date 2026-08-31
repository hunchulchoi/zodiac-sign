import type { ReactNode } from "react";
import { DemoBanner } from "./demo-banner";

export default function EventLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      {children}
      <DemoBanner />
    </>
  );
}
