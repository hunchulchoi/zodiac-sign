"use client";

import type { CSSProperties } from "react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/features/zodiac/catalog";

const DRAFT_STORAGE_KEY = "zodiac-event-draft";
const stars = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"];
const demoPersonas = [
  { id: "starlight", label: "별빛 손님" },
  { id: "comet", label: "혜성 손님" },
  { id: "moon", label: "달빛 손님" },
] as const;

const constellationArt: Record<ZodiacSign["slug"], { path: string; stars: readonly [number, number][] }> = {
  aries: { path: "M5 34 L13 17 L23 25 L31 9 L43 19", stars: [[5, 34], [23, 25], [43, 19]] },
  taurus: { path: "M5 14 L15 24 L24 12 L33 24 L43 14", stars: [[5, 14], [24, 12], [43, 14]] },
  gemini: { path: "M8 11 L17 18 L13 36 M17 18 L32 14 L39 31 M13 36 L28 33", stars: [[8, 11], [32, 14], [28, 33]] },
  cancer: { path: "M6 27 L15 16 L27 20 L39 11 M27 20 L34 35 L43 29", stars: [[6, 27], [27, 20], [43, 29]] },
  leo: { path: "M6 32 L15 22 L23 27 L29 12 L42 18 L37 35", stars: [[6, 32], [29, 12], [37, 35]] },
  virgo: { path: "M6 13 L14 25 L23 17 L31 30 L42 20 M31 30 L38 38", stars: [[6, 13], [31, 30], [38, 38]] },
  libra: { path: "M5 29 L14 18 L24 24 L34 14 L43 27 M14 36 L35 36", stars: [[5, 29], [34, 14], [35, 36]] },
  scorpio: { path: "M6 16 L13 29 L23 20 L31 33 L42 13 M31 33 L43 36", stars: [[6, 16], [31, 33], [43, 36]] },
  sagittarius: { path: "M7 36 L18 27 L27 31 L41 10 M30 10 L41 10 L41 21", stars: [[7, 36], [27, 31], [41, 10]] },
  capricorn: { path: "M5 20 L15 12 L22 28 L31 17 L42 25 M22 28 L32 37", stars: [[5, 20], [22, 28], [32, 37]] },
  aquarius: { path: "M5 18 L13 12 L21 20 L29 14 L37 22 L44 16 M7 32 L17 27 L27 34 L39 29", stars: [[5, 18], [29, 14], [39, 29]] },
  pisces: { path: "M6 13 L16 20 L24 12 L32 21 L42 14 M16 20 L14 35 L32 21 L35 36", stars: [[6, 13], [24, 12], [35, 36]] },
};

function ZodiacConstellation({ sign }: { sign: ZodiacSign }) {
  const art = constellationArt[sign.slug];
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
  authenticated: boolean;
  authError?: string;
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

export function EventWizard({ initialSign, initialSpot, authenticated, authError }: EventWizardProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => draftFromStorage(initialSign, initialSpot));
  const [step, setStep] = useState(() => initialSign || draft.sign ? 2 : 1);
  const [isAuthenticated, setIsAuthenticated] = useState(authenticated);
  const [error, setError] = useState(authError ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isParticipationSubmitting, setIsParticipationSubmitting] = useState(false);
  const [isSubmissionDelayed, setIsSubmissionDelayed] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const selectionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedSign = useMemo(() => ZODIAC_SIGNS.find((item) => item.slug === draft.sign), [draft.sign]);

  useEffect(() => {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  }, [draft]);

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

  function setField<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setError("");
  }

  function selectSign(sign: ZodiacSign["slug"]) {
    if (isSelecting) return;
    setField("sign", sign);
    setIsSelecting(true);
    selectionTimer.current = setTimeout(() => {
      setStep(2);
      setIsSelecting(false);
    }, 260);
  }

  async function authenticateDemo(persona: (typeof demoPersonas)[number]["id"]) {
    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona }),
      });
      const data = await response.json() as { message?: string };
      if (!response.ok) throw new Error(data.message ?? "시연용 인증을 완료하지 못했습니다.");
      setIsAuthenticated(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "시연용 인증을 완료하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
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
    if (!isAuthenticated) {
      setError("카드와 쿠폰을 보관하려면 인증을 먼저 완료해 주세요.");
      return;
    }
    setIsSubmitting(true);
    setIsParticipationSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/participations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, optionalConsent: false }),
      });
      const data = await response.json() as { participationId?: string; message?: string };
      if (!response.ok || !data.participationId) throw new Error(data.message ?? "참여를 저장하지 못했습니다.");
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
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
          <div className="wizard-panel guidance-panel" aria-labelledby="guidance-title">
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
              <section className="identity-panel" aria-labelledby="identity-title">
                <h2 id="identity-title">내 혜택을 보관할게요</h2>
                <p className="panel-copy">인증하면 발급된 행운 카드와 쿠폰을 나중에도 다시 찾을 수 있어요.</p>
                {isAuthenticated ? <div className="auth-complete" role="status">✓ 인증이 완료되었어요. 이제 이벤트에 참여할 수 있어요.</div> : <>
                  <a className="kakao-button" href="/api/auth/kakao/start">카카오로 내 혜택 보관하기</a>
                  <div className="demo-auth"><strong>행사 시연용 계정</strong><p>아래 계정은 화면을 체험하기 위한 시연용입니다. 실제 회원 가입이 아닙니다.</p><div>{demoPersonas.map((persona) => <button type="button" key={persona.id} disabled={isSubmitting} onClick={() => authenticateDemo(persona.id)}>{persona.label}</button>)}</div></div>
                </>}
              </section>
            </div>
          </div>
        )}
      </div>

      {error && <p className="wizard-error" role="alert">{error}</p>}
      {step > 1 && <footer className="wizard-actions">
        <button className="back-button" type="button" onClick={() => { setStep((current) => current - 1); setError(""); }}>이전</button>
        <button className="primary-action" type="button" onClick={submitParticipation} disabled={isSubmitting || !isAuthenticated}>{isSubmitting ? "별빛을 모으는 중" : "이벤트 참여하기"} <span aria-hidden="true">✦</span></button>
      </footer>}
      {isParticipationSubmitting && <div className="submission-overlay" role="status" aria-live="polite">
        <div className="submission-constellation" aria-hidden="true"><i /><i /><i /><i /><span /></div>
        <strong>소원을 별빛으로 엮고 있어요</strong>
        <p>{isSubmissionDelayed ? "시간이 조금 걸리고 있어요. 입력 내용은 안전하게 보관되어 있으니 잠시만 기다려 주세요." : "나만의 결과 카드를 준비하고 있어요."}</p>
      </div>}
    </section>
  );
}
