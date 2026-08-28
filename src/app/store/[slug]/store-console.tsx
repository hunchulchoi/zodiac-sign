"use client";

import { FormEvent, useEffect, useState } from "react";

type Result = { status: "REDEEMED" | "ALREADY_REDEEMED" | "NOT_FOUND"; storeName?: string; redeemedAt?: string };

export function StoreConsole({ slug, storeName, authenticated }: { slug: string; storeName: string; authenticated: boolean }) {
  const [pin, setPin] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Result>();

  useEffect(() => setHydrated(true), []);

  async function login() {
    setBusy(true); setMessage("");
    const response = await fetch(`/api/store/${slug}/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin }) });
    if (response.ok) window.location.reload();
    else { const body = await response.json().catch(() => ({})); setMessage(body.message ?? "인증하지 못했습니다."); setBusy(false); }
  }

  async function redeem() {
    setBusy(true); setMessage(""); setResult(undefined);
    const response = await fetch(`/api/store/${slug}/redeem`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) setMessage(body.message ?? "처리하지 못했습니다.");
    else setResult(body);
    setBusy(false);
  }

  return <section className="store-console" aria-labelledby="store-title">
    <p className="store-badge">[매장 전용] 현장 직원 확인 화면</p>
    <h1 id="store-title">{storeName}</h1>
    {!authenticated ? <form onSubmit={(event: FormEvent) => { event.preventDefault(); void login(); }}><label htmlFor="store-pin">직원 PIN</label><input id="store-pin" inputMode="numeric" autoComplete="one-time-code" value={pin} onChange={(event) => setPin(event.target.value)} maxLength={8} required disabled={busy || !hydrated} /><button type="button" onClick={() => void login()} disabled={busy || !hydrated}>{busy ? "확인 중" : "직원 인증"}</button></form>
      : <form onSubmit={(event: FormEvent) => { event.preventDefault(); void redeem(); }}><label htmlFor="coupon-code">쿠폰 번호</label><input id="coupon-code" autoCapitalize="characters" autoComplete="off" placeholder="STAR-XXXXXXXX" value={code} onChange={(event) => setCode(event.target.value)} maxLength={32} required disabled={busy || !hydrated} /><button type="button" onClick={() => void redeem()} disabled={busy || !hydrated}>{busy ? "처리 중" : "사용 완료 처리"}</button></form>}
    <div className="store-result" aria-live="polite">
      {message && <p className="state-error">{message}</p>}
      {result?.status === "REDEEMED" && <><strong className="state-success">사용 완료되었습니다</strong><p>주문 처리를 진행해 주세요.</p></>}
      {result?.status === "ALREADY_REDEEMED" && <><strong className="state-used">이미 사용된 쿠폰입니다</strong><p>{result.storeName} · {new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" }).format(new Date(result.redeemedAt!))}</p></>}
      {result?.status === "NOT_FOUND" && <p className="state-error">올바른 쿠폰 번호를 다시 확인해 주세요.</p>}
    </div>
  </section>;
}
