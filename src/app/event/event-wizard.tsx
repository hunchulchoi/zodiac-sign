"use client";

import type { CSSProperties } from "react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/features/zodiac/catalog";
import { CONSTELLATION_ART } from "@/features/zodiac/constellation";

const DRAFT_STORAGE_KEY = "zodiac-event-draft";
const PARTICIPATION_STORAGE_KEY = "zodiac-event-participation";
const DEVICE_STORAGE_KEY = "zodiac-event-device-id";
const stars = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"];

function ZodiacConstellation({ sign }: { sign: ZodiacSign }) {
  const art = CONSTELLATION_ART[sign.slug];
  return <span className="zodiac-image" aria-hidden="true">
    <svg data-zodiac-image={sign.slug} viewBox="0 0 48 48" role="presentation">
      <path d={art.path} />
      {art.stars.map(([x, y], index) => <circle key={`${x}-${y}`} cx={x} cy={y} r={index === 1 ? 1.5 : 1.8} />)}
    </svg>
  </span>;
}

type Draft = {
  sign: ZodiacSign["slug"] | "";
  spot: string;
  wish: string;
  requiredConsent: boolean;
};

type EventWizardProps = {
  initialSign?: ZodiacSign["slug"];
  initialSpot?: string;
  restoreInvalid?: boolean;
};

function draftFromStorage(initialSign?: ZodiacSign["slug"], initialSpot?: string): Draft {
  if (typeof window === "undefined") {
    return { sign: initialSign ?? "", spot: initialSpot ?? "", wish: "", requiredConsent: false };
  }

  try {
    const stored = JSON.parse(sessionStorage.getItem(DRAFT_STORAGE_KEY) ?? "{}") as Partial<Draft>;
    const sign = initialSign ?? (ZODIAC_SIGNS.some((item) => item.slug === stored.sign) ? stored.sign : "");
    return {
      sign: sign as Draft["sign"],
      spot: initialSpot ?? (typeof stored.spot === "string" ? stored.spot.slice(0, 100) : ""),
      wish: typeof stored.wish === "string" ? stored.wish.slice(0, 40) : "",
      requiredConsent: stored.requiredConsent === true,
    };
  } catch {
    return { sign: initialSign ?? "", spot: initialSpot ?? "", wish: "", requiredConsent: false };
  }
}

function browserDeviceId() {
  const generated = globalThis.crypto.randomUUID();
  try {
    const stored = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (stored && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(stored)) return stored;
    localStorage.setItem(DEVICE_STORAGE_KEY, generated);
  } catch { /* The current attempt can still use an ephemeral id. */ }
  return generated;
}

function withParticipationLock<T>(action: () => Promise<T>) {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("zodiac-event-participation", action);
  }
  return action();
}

export function EventWizard({ initialSign, initialSpot, restoreInvalid = false }: EventWizardProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => draftFromStorage(initialSign, initialSpot));
  const [step, setStep] = useState(() => initialSign || draft.sign ? 2 : 1);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isParticipationSubmitting, setIsParticipationSubmitting] = useState(false);
  const [isSubmissionDelayed, setIsSubmissionDelayed] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [showQrIntro, setShowQrIntro] = useState(Boolean(initialSign));
  const selectionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedSign = useMemo(() => ZODIAC_SIGNS.find((item) => item.slug === draft.sign), [draft.sign]);

  useEffect(() => {
    if (!initialSign) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShowQrIntro(false);
      return;
    }
    const timer = window.setTimeout(() => setShowQrIntro(false), 3000);
    return () => window.clearTimeout(timer);
  }, [initialSign]);

  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft)); } catch { /* Continue without draft recovery. */ }
  }, [draft]);

  useEffect(() => {
    try {
      if (restoreInvalid) {
        localStorage.removeItem(PARTICIPATION_STORAGE_KEY);
        return;
      }
      const participationId = localStorage.getItem(PARTICIPATION_STORAGE_KEY);
      if (participationId && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(participationId)) {
        router.replace(`/event/result/${participationId}`);
      }
    } catch { /* Continue with a fresh participation when storage is unavailable. */ }
  }, [restoreInvalid, router]);

  useEffect(() => () => {
    if (selectionTimer.current) clearTimeout(selectionTimer.current);
  }, []);

  useEffect(() => {
    if (!isParticipationSubmitting) {
      setIsSubmissionDelayed(false);
      return;
    }
    const timer = setTimeout(() => setIsSubmissionDelayed(true), 8_000);
    return () => clearTimeout(timer);
  }, [isParticipationSubmitting]);

  const [stepDirection, setStepDirection] = useState<"forward" | "backward">("forward");

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo?.({ top: 0, left: 0, behavior: "smooth" });
    document.documentElement?.scrollTo?.({ top: 0, left: 0, behavior: "smooth" });
    document.body?.scrollTo?.({ top: 0, left: 0, behavior: "smooth" });
    const scrollContainers = document.querySelectorAll(
      ".event-shell, .result-shell, .coupon-shell, .event-layout-shell"
    );
    scrollContainers.forEach((el) => {
      el.scrollTo?.({ top: 0, left: 0, behavior: "smooth" });
    });
  }, [step]);

  function setField<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setError("");
  }

  function selectSign(sign: ZodiacSign["slug"]) {
    if (isSelecting) return;
    setField("sign", sign);
    setIsSelecting(true);
    selectionTimer.current = setTimeout(() => {
      setStepDirection("forward");
      setStep(2);
      setIsSelecting(false);
    }, 260);
  }

  async function submitParticipation() {
    if (!draft.wish.trim()) {
      setError("소원을 40자 이내로 적어 주세요.");
      return;
    }
    if (!draft.requiredConsent) {
      setError("이벤트 참여를 위해 필수 동의가 필요합니다.");
      return;
    }
    setIsSubmitting(true);
    setIsParticipationSubmitting(true);
    setError("");
    try {
      const response = await withParticipationLock(() => fetch("/api/participations", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Zodiac-Device-Id": browserDeviceId() },
        body: JSON.stringify({ ...draft, optionalConsent: false }),
      }));
      const data = await response.json() as { participationId?: string; message?: string };
      if (!response.ok || !data.participationId) throw new Error(data.message ?? "참여를 저장하지 못했습니다.");
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      try { localStorage.setItem(PARTICIPATION_STORAGE_KEY, data.participationId); } catch { /* Current result remains available. */ }
      router.push(`/event/result/${data.participationId}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "참여를 저장하지 못했습니다.");
      setIsSubmitting(false);
      setIsParticipationSubmitting(false);
    }
  }

  const headline = initialSign && selectedSign
    ? `${selectedSign.koreanName}의 별빛이 도착했어요`
    : "나의 별자리를 찾아볼까요?";
  const progressStep = step === 1 ? 1 : 2;

  return (
    <section className="wizard-card" aria-labelledby="event-title">
      {showQrIntro && selectedSign && <div className="qr-entry-intro" role="status" aria-live="polite" style={{ "--sign-color": selectedSign.accentColor, position: "fixed" } as CSSProperties}>
        <div className="qr-entry-burst" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
        <div className="qr-entry-constellation" aria-hidden="true"><ZodiacConstellation sign={selectedSign} /></div>
        <p className="eyebrow">QR STAR FOUND</p>
        <strong>{selectedSign.koreanName}의 별빛을 발견했어요</strong>
      </div>}
      <div className="ambient-stars" aria-hidden="true">
        {stars.map((star) => <i className={`star star-${star}`} key={star} />)}
      </div>
      <header className="wizard-header">
        <p className="eyebrow">ZODIAC WISH EVENT</p>
        <div className="wizard-progress" aria-label={`진행 단계 ${progressStep}/2`}><span>{progressStep}</span><span>/2</span></div>
        <h1 id="event-title">{headline}</h1>
        <p>{initialSign ? "QR로 연결된 별자리를 확인하고 소원을 남겨 보세요." : "별자리를 고르면 오늘의 행운과 이벤트 혜택을 안내해 드려요."}</p>
      </header>

      <div className="wizard-stage" data-step={step}>
        {step === 1 && (
          <div className="wizard-panel" aria-labelledby="select-sign-title">
            <div className="constellation" aria-hidden="true">
              <svg viewBox="0 0 240 130" role="presentation"><path d="M14 105 L60 35 L112 82 L164 23 L225 72" /><circle cx="14" cy="105" r="4" /><circle cx="60" cy="35" r="4" /><circle cx="112" cy="82" r="4" /><circle cx="164" cy="23" r="4" /><circle cx="225" cy="72" r="4" /></svg>
            </div>
            <h2 id="select-sign-title">어느 별자리인가요?</h2>
            <p className="panel-copy">나의 별을 선택하면 행운의 방향을 알려 드릴게요.</p>
            <div className="zodiac-grid" role="radiogroup" aria-label="별자리 선택">
              {ZODIAC_SIGNS.map((sign) => {
                const selected = draft.sign === sign.slug;
                return <button className="zodiac-choice" data-selected={selected || undefined} data-confirming={selected && isSelecting || undefined} disabled={isSelecting} key={sign.slug} onClick={() => selectSign(sign.slug)} role="radio" aria-checked={selected} style={{ "--sign-color": sign.accentColor } as CSSProperties} type="button"><ZodiacConstellation sign={sign} /><strong>{sign.koreanName}</strong><small>{sign.dateRange}</small></button>;
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="wizard-sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="guidance-title" onClick={(e) => { if (e.target === e.currentTarget) { setStepDirection("backward"); setStep(1); setError(""); } }}>
            <div className="wizard-sheet-layer">
              <div className="wizard-sheet-handle" aria-hidden="true" />
              <div className="wizard-sheet-header">
                <div className="wizard-progress" aria-hidden="true"><span>2</span><span>/2</span></div>
                <button className="wizard-sheet-close" type="button" aria-label="별자리 다시 선택하기" onClick={() => { setStepDirection("backward"); setStep(1); setError(""); }}>✕</button>
              </div>

              <div className="wizard-sheet-body">
                <div className="wizard-panel guidance-panel">
                  <span className="guidance-orbit" aria-hidden="true" style={{ "--sign-color": selectedSign?.accentColor ?? "var(--warm-gold)" } as CSSProperties}>{selectedSign && <ZodiacConstellation sign={selectedSign} />}</span>
                  <p className="eyebrow">{selectedSign?.koreanName ?? "YOUR SIGN"}</p>
                  <h2 id="guidance-title">별빛이 건네는 오늘의 안내</h2>
                  <p className="fortune">“{selectedSign?.fortune ?? "당신의 별빛이 좋은 방향을 비춰 줄 거예요."}”</p>
                  <div className="combined-participation">
                    <section aria-labelledby="wish-title">
                      <h2 id="wish-title">소원을 적고 이벤트에 응모하세요</h2>
                      <p className="panel-copy">소원 카드를 만들고 매장에서 사용할 수 있는 쿠폰을 받아보세요.</p>
                      <div className="wish-examples" aria-label="소원 예시"><span>예시</span><button type="button" onClick={() => setField("wish", "오늘도 건강하고 웃는 하루")}>오늘도 건강하고 웃는 하루</button><button type="button" onClick={() => setField("wish", "소중한 사람과 행복한 시간")}>소중한 사람과 행복한 시간</button></div>
                      <label className="wish-field" htmlFor="wish" data-at-limit={draft.wish.length === 40 || undefined}><span className="sr-only">소원</span><textarea id="wish" value={draft.wish} maxLength={40} onChange={(event) => setField("wish", event.target.value)} placeholder="별에게 전할 나의 소원" rows={3} /><small data-near-limit={draft.wish.length >= 35 || undefined} data-at-limit={draft.wish.length === 40 || undefined}>{draft.wish.length}/40자</small></label>
                      <div className="consent-boxes">
                        <label><input type="checkbox" checked={draft.requiredConsent} onChange={(event) => setField("requiredConsent", event.target.checked)} /><span><strong>[필수] 이벤트 참여 및 카드·쿠폰 발급 동의</strong><small>소원 카드와 쿠폰을 만들고 보관하는 데 필요해요.</small></span></label>
                      </div>
                    </section>
                  </div>
                </div>

                {error && <p className="wizard-error" role="alert">{error}</p>}
              </div>

              <footer className="wizard-actions">
                <button className="back-button" type="button" onClick={() => { setStepDirection("backward"); setStep(1); setError(""); }}>이전</button>
                <button className="primary-action" type="button" onClick={submitParticipation} disabled={isSubmitting || !draft.wish.trim() || !draft.requiredConsent}>{isSubmitting ? "별빛을 모으는 중" : "이벤트 참여하기"} <span aria-hidden="true">✦</span></button>
              </footer>
            </div>
          </div>
        )}
      </div>
      {isParticipationSubmitting && (
        <div className="submission-overlay" role="status" aria-live="polite">
          <div className="submission-card">
            <div className="submission-constellation" aria-hidden="true">
              <svg viewBox="0 0 140 84">
                <path d="M 13 70 L 49 15 L 92 68 L 130 13" />
              </svg>
              <i /><i /><i /><i />
            </div>
            <p className="eyebrow">STARDUST WEAVING</p>
            <strong>소원을 별빛으로 엮고 있어요</strong>
            <p>{isSubmissionDelayed ? "시간이 조금 걸리고 있어요. 입력 내용은 안전하게 보관되어 있으니 잠시만 기다려 주세요." : "나만의 결과 카드를 준비하고 있어요."}</p>
          </div>
        </div>
      )}
    </section>
  );
}
