"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { DashboardStats } from "@/features/reporting/service";

const number = new Intl.NumberFormat("ko-KR");

export function Dashboard({ initialStats }: { initialStats: DashboardStats }) {
  const [stats, setStats] = useState(initialStats);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const requestSequence = useRef(0);

  const refresh = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    const sequence = ++requestSequence.current;
    requestRef.current = controller;
    setLoading(true);
    const response = await fetch("/api/admin/stats", { cache: "no-store", signal: controller.signal }).catch(() => undefined);
    if (controller.signal.aborted || sequence !== requestSequence.current) return;
    setLoading(false);
    if (!response?.ok) {
      setError("최신 집계를 불러오지 못했습니다.");
      return;
    }
    const nextStats = await response.json();
    if (controller.signal.aborted || sequence !== requestSequence.current) return;
    setStats(nextStats);
    setError("");
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const syncPolling = () => {
      if (timer) clearInterval(timer);
      timer = undefined;
      if (document.hidden) requestRef.current?.abort();
      else timer = setInterval(refresh, 15_000);
    };
    syncPolling();
    document.addEventListener("visibilitychange", syncPolling);
    return () => {
      if (timer) clearInterval(timer);
      requestSequence.current += 1;
      requestRef.current?.abort();
      document.removeEventListener("visibilitychange", syncPolling);
    };
  }, [refresh]);

  const maxSign = Math.max(1, ...stats.zodiac.map((row) => row.count));
  return (
    <>
      <header className="admin-header">
        <div><p className="eyebrow">LIVE DASHBOARD</p><h1>별빛 정원 운영 현황</h1></div>
        <div className="admin-updated"><span>최근 갱신 {new Date(stats.updatedAt).toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul" })}</span><button onClick={refresh} disabled={loading}>{loading ? "갱신 중…" : "새로고침"}</button></div>
      </header>
      {error && <div className="admin-error" role="alert">{error} <button onClick={refresh}>다시 시도</button></div>}
      <section className="admin-kpis" aria-label="핵심 집계">
        {[["참여 완료", stats.totals.participants], ["쿠폰 발급", stats.totals.issued], ["쿠폰 사용", stats.totals.redeemed], ["쿠폰 잔여", stats.totals.remaining]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{number.format(Number(value))}</strong></article>)}
      </section>
      <div className="admin-grid">
        <section className="admin-panel"><h2>별자리별 참여</h2><ul className="zodiac-bars">{stats.zodiac.map((row) => <li key={row.sign}><span>{row.name}</span><div><i style={{ width: `${row.count / maxSign * 100}%`, background: row.color }} /></div><strong>{number.format(row.count)}</strong></li>)}</ul></section>
        <section className="admin-panel"><h2>시간대별 참여 <small>서울 시간</small></h2><div className="hour-grid">{stats.hourly.map((row) => <div key={row.hour} className={row.count ? "is-active" : ""}><span>{String(row.hour).padStart(2, "0")}시</span><strong>{row.count}</strong></div>)}</div></section>
      </div>
      <section className="admin-panel"><h2>매장별 쿠폰 사용</h2><div className="admin-table-wrap"><table><thead><tr><th>매장</th><th>사용 완료</th></tr></thead><tbody>{stats.stores.map((store) => <tr key={store.id}><td>{store.name}</td><td>{number.format(store.redeemed)}건</td></tr>)}</tbody></table></div></section>
    </>
  );
}
