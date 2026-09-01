import type { ReactNode } from "react";
import { DemoBanner } from "./demo-banner";
import { SiteFooter } from "@/app/site-footer";

export default function EventLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="event-layout-shell">
      {children}
      <SiteFooter hideNav={true} />
      <DemoBanner />
    </div>
  );
}
