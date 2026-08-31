"use client";

import React, { useEffect, useState } from "react";

const DISMISSED_KEY = "zodiac-event-demo-notice-dismissed";

export function DemoBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(localStorage.getItem(DISMISSED_KEY) !== "1");
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    setVisible(false);
    try { localStorage.setItem(DISMISSED_KEY, "1"); } catch { /* Keep the dismissal for this screen. */ }
  }

  if (!visible) return null;

  return (
    <aside className="event-demo-banner" role="status" aria-live="polite">
      <span aria-hidden="true">DEMO</span>
      <p><strong>테스트용 데모 페이지입니다.</strong><small>실제 행사에서는 내용과 디자인이 변경될 수 있습니다.</small></p>
      <button type="button" onClick={dismiss} aria-label="데모 안내 닫기">×</button>
    </aside>
  );
}
