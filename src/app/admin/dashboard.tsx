"use client";

import React, { type CSSProperties, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DashboardStats } from "@/features/reporting/service";

const number = new Intl.NumberFormat("ko-KR");
type DateRange = { from: string; to: string };
const hourSeries = [
  { key: "visits", label: "접속", color: "#5368d8" },
  { key: "participations", label: "참여", color: "#25a18e" },
  { key: "couponsIssued", label: "쿠폰 발급", color: "#e4a11b" },
  { key: "couponsRedeemed", label: "쿠폰 사용", color: "#d95f76" },
] as const;

export function Dashboard({ initialStats, initialRange = { from: "", to: "" } }: { initialStats: DashboardStats; initialRange?: DateRange }) {
  const [stats, setStats] = useState(initialStats);
  const [error, setError] = useState("");
  const [rangeError, setRangeError] = useState("");
  const [loading, setLoading] = useState(false);
  const [zodiacDetail, setZodiacDetail] = useState<DashboardStats["zodiac"][number] | null>(null);
  const [hourDetail, setHourDetail] = useState<DashboardStats["hourly"][number] | null>(null);
  const [range, setRange] = useState(initialRange);
  const [appliedRange, setAppliedRange] = useState(initialRange);
  const requestRef = useRef<AbortController | undefined>(undefined);
  const requestSequence = useRef(0);

  const refresh = useCallback(async (targetRange: DateRange = appliedRange, applyRange = false) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    const sequence = ++requestSequence.current;
    requestRef.current = controller;
    setLoading(true);
    const query = targetRange.from && targetRange.to ? `?from=${targetRange.from}&to=${targetRange.to}` : "";
    const response = await fetch(`/api/admin/stats${query}`, { cache: "no-store", signal: controller.signal }).catch(() => undefined);
    if (controller.signal.aborted || sequence !== requestSequence.current) return;
    setLoading(false);
    if (!response?.ok) {
      setError("최신 집계를 불러오지 못했습니다.");
      return;
    }
    const nextStats = await response.json();
    if (controller.signal.aborted || sequence !== requestSequence.current) return;
    setStats(nextStats);
    if (applyRange) setAppliedRange(targetRange);
    setError("");
  }, [appliedRange]);

  function submitRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!range.from || !range.to || range.from > range.to) {
      setRangeError("시작일과 종료일을 올바르게 선택해 주세요.");
      return;
    }
    setRangeError("");
    void refresh(range, true);
  }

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

  const zodiacTotal = stats.zodiac.reduce((sum, row) => sum + row.count, 0);
  const zodiacSegments = useMemo(() => {
    let start = 0;
    return stats.zodiac.filter((row) => row.count > 0).map((row) => {
      const length = row.count / zodiacTotal * 100;
      const segment = { ...row, start, length, percent: length.toFixed(1) };
      const end = start + length;
      start = end;
      return segment;
    });
  }, [stats.zodiac, zodiacTotal]);
  const maxHour = Math.max(0, ...stats.hourly.flatMap((row) => hourSeries.map((series) => row[series.key])));
  const rangeChanged = range.from !== appliedRange.from || range.to !== appliedRange.to;
  return (
    <>
      <header className="admin-header">
        <div><p className="eyebrow">LIVE DASHBOARD</p><h1>별빛 정원 운영 현황</h1></div>
        <div className="admin-updated"><span>최근 갱신 {new Date(stats.updatedAt).toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul" })}</span><button onClick={() => void refresh()} disabled={loading}>{loading ? "갱신 중…" : "새로고침"}</button></div>
      </header>
      <form className="admin-period-filter" onSubmit={submitRange}>
        <div><label htmlFor="admin-from">시작일</label><input id="admin-from" type="date" value={range.from} onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))} /></div>
        <span aria-hidden="true">—</span>
        <div><label htmlFor="admin-to">종료일</label><input id="admin-to" type="date" value={range.to} onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))} /></div>
        <button type="submit" disabled={loading}>{loading ? "조회 중…" : "조회"}</button>
        <small className={rangeChanged ? "is-pending" : undefined}>{rangeChanged ? "기간이 변경되었습니다. 조회를 눌러 적용해 주세요." : appliedRange.from && appliedRange.to ? `적용 기간: ${appliedRange.from} 00:00 ~ ${appliedRange.to} 23:59 (KST, 종료일 포함)` : "전체 기간"}</small>
      </form>
      {rangeError && <div className="admin-error" role="alert">{rangeError}</div>}
      {error && <div className="admin-error" role="alert">{error} <button onClick={() => void refresh()}>다시 시도</button></div>}
      <section className="admin-kpis" aria-label="핵심 집계">
        {[["참여 완료", stats.totals.participants], ["쿠폰 발급", stats.totals.issued], ["쿠폰 사용", stats.totals.redeemed], ["쿠폰 잔여", stats.totals.remaining]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{number.format(Number(value))}</strong></article>)}
      </section>
      <div className="admin-grid">
        <section className="admin-panel"><h2>별자리별 참여</h2>{zodiacTotal ? <div className="zodiac-pie-layout"><div className="zodiac-pie-wrap"><svg className="zodiac-pie" role="group" aria-label={`별자리별 참여 파이 그래프: 총 ${zodiacTotal}건`} viewBox="0 0 100 100">{zodiacSegments.map((row) => <circle key={row.sign} role="button" tabIndex={0} aria-label={`${row.name} 참여 ${row.count}건 ${row.percent}%`} cx="50" cy="50" r="38" pathLength="100" fill="none" stroke={row.color} strokeWidth="24" strokeDasharray={`${row.length} ${100 - row.length}`} strokeDashoffset={-row.start} onMouseEnter={() => setZodiacDetail(row)} onMouseLeave={() => setZodiacDetail(null)} onFocus={() => setZodiacDetail(row)} onBlur={() => setZodiacDetail(null)} onClick={() => setZodiacDetail(row)} />)}</svg><div className="zodiac-pie-center"><strong>{number.format(zodiacTotal)}</strong><span>총 참여</span></div>{zodiacDetail && <div className="chart-tooltip zodiac-tooltip" role="tooltip">{zodiacDetail.name} · 참여 {number.format(zodiacDetail.count)}건 · {(zodiacDetail.count / zodiacTotal * 100).toFixed(1)}%</div>}</div><ul className="zodiac-legend">{stats.zodiac.map((row) => <li key={row.sign}><i style={{ background: row.color }} /><span>{row.name}</span><strong>{number.format(row.count)}건</strong><small>{(row.count / zodiacTotal * 100).toFixed(1)}%</small></li>)}</ul></div> : <p className="admin-empty">선택 기간에 참여 데이터가 없습니다.</p>}</section>
        <section className="admin-panel"><h2>시간대별 전환 흐름 <small>서울 시간</small></h2>{maxHour ? <><ul className="hour-legend" aria-label="시간대별 지표 범례">{hourSeries.map((series) => <li key={series.key}><i style={{ background: series.color }} /><span>{series.label}</span></li>)}</ul><div className="hour-chart-wrap"><div className="hour-chart" role="group" aria-label={`시간대별 접속·참여·쿠폰 발급·쿠폰 사용 막대그래프: 최대 ${maxHour}건`}>{stats.hourly.map((row) => <button type="button" className="hour-column" aria-label={`${String(row.hour).padStart(2, "0")}시 접속 ${row.visits}건, 참여 ${row.participations}건, 쿠폰 발급 ${row.couponsIssued}건, 쿠폰 사용 ${row.couponsRedeemed}건`} key={row.hour} onMouseEnter={() => setHourDetail(row)} onMouseLeave={() => setHourDetail(null)} onFocus={() => setHourDetail(row)} onBlur={() => setHourDetail(null)} onClick={() => setHourDetail(row)}><span className="hour-bars" aria-hidden="true">{hourSeries.map((series) => <i key={series.key} style={{ height: `${row[series.key] / maxHour * 100}%`, background: series.color } as CSSProperties} />)}</span><span>{String(row.hour).padStart(2, "0")}</span></button>)}</div>{hourDetail && <div className="chart-tooltip hour-tooltip" role="tooltip"><strong>{String(hourDetail.hour).padStart(2, "0")}시</strong><span>접속 {number.format(hourDetail.visits)}건</span><span>참여 {number.format(hourDetail.participations)}건</span><span>쿠폰 발급 {number.format(hourDetail.couponsIssued)}건</span><span>쿠폰 사용 {number.format(hourDetail.couponsRedeemed)}건</span></div>}</div></> : <p className="admin-empty">선택 기간에 접속·참여·쿠폰 데이터가 없습니다.</p>}</section>
      </div>
      <section className="admin-panel"><h2>매장별 쿠폰 사용</h2><div className="admin-table-wrap"><table><thead><tr><th>매장</th><th>사용 완료</th></tr></thead><tbody>{stats.stores.map((store) => <tr key={store.id}><td>{store.name}</td><td>{number.format(store.redeemed)}건</td></tr>)}</tbody></table></div></section>
    </>
  );
}
