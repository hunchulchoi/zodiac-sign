"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LOCAL_KEYS = ["zodiac-event-participation", "zodiac-event-device-id"];
const SESSION_KEYS = ["zodiac-event-draft"];

function ActiveDemoResetTrigger() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function reset() {
    if (!window.confirm("이 브라우저의 테스트 참여 기록을 초기화할까요? 서버의 이벤트 데이터는 삭제되지 않습니다.")) return;
    const response = await fetch("/api/demo/reset", { method: "POST" }).catch(() => undefined);
    if (!response?.ok) {
      setError("초기화하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      return;
    }
    for (const key of LOCAL_KEYS) localStorage.removeItem(key);
    for (const key of SESSION_KEYS) sessionStorage.removeItem(key);
    router.replace("/event");
    router.refresh();
  }

  return <>
    <button className="demo-reset-trigger" type="button" aria-label="MVP 테스트 응모 초기화" onDoubleClick={reset}>행운을</button>
    {error && <span className="sr-only" role="alert">{error}</span>}
  </>;
}

export function DemoResetTrigger({ enabled }: { enabled: boolean }) {
  if (!enabled) return <>행운을</>;
  return <ActiveDemoResetTrigger />;
}

