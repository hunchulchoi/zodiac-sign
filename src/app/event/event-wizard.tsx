"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { ZODIAC_SIGNS, type ZodiacSign } from "@/features/zodiac/catalog";

const DRAFT_STORAGE_KEY = "zodiac-event-draft";
const stars = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"];
const demoPersonas = [
  { id: "starlight", label: "별빛 손님" },
  { id: "comet", label: "혜성 손님" },
  { id: "moon", label: "달빛 손님" },
] as const;

type Draft = {
  sign: ZodiacSign["slug"] | "";
  spot: string;
  wish: string;
  requiredConsent: boolean;
  optionalConsent: boolean;
};

type EventWizardProps = {
  initialSign?: ZodiacSign["slug"];
  initialSpot?: string;
  authenticated: boolean;
  authError?: string;
};

function draftFromStorage(initialSign?: ZodiacSign["slug"], initialSpot?: string): Draft {
  if (typeof window === "undefined") {
    return { sign: initialSign ?? "", spot: initialSpot ?? "", wish: "", requiredConsent: false, optionalConsent: false };
  }

  try {
    const stored = JSON.parse(sessionStorage.getItem(DRAFT_STORAGE_KEY) ?? "{}") as Partial<Pick<Draft, "sign" | "spot">>;
    const sign = initialSign ?? (ZODIAC_SIGNS.some((item) => item.slug === stored.sign) ? stored.sign : "");
    return { sign: sign as Draft["sign"], spot: initialSpot ?? stored.spot ?? "", wish: "", requiredConsent: false, optionalConsent: false };
  } catch {
    return { sign: initialSign ?? "", spot: initialSpot ?? "", wish: "", requiredConsent: false, optionalConsent: false };
  }
}

export function EventWizard({ initialSign, initialSpot, authenticated, authError }: EventWizardProps) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>(() => draftFromStorage(initialSign, initialSpot));
  const [isAuthenticated, setIsAuthenticated] = useState(authenticated);
  const [error, setError] = useState(authError ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [participationId, setParticipationId] = useState<string>();
  const selectedSign = useMemo(() => ZODIAC_SIGNS.find((item) => item.slug === draft.sign), [draft.sign]);

  useEffect(() => {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ sign: draft.sign, spot: draft.spot }));
  }, [draft.sign, draft.spot]);

  function setField<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setError("");
  }

  function moveNext() {
    if (step === 1 && !draft.sign) {
      setError("별자리를 하나 선택해 주세요.");
      return;
    }
    if (step === 3) {
      if (!draft.wish.trim()) {
        setError("소원을 40자 이내로 적어 주세요.");
        return;
      }
      if (!draft.requiredConsent) {
        setError("이벤트 참여를 위해 필수 동의가 필요합니다.");
        return;
      }
    }
    setStep((current) => Math.min(4, current + 1));
    setError("");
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
    if (!isAuthenticated) {
      setError("카드와 쿠폰을 보관하려면 인증을 먼저 완료해 주세요.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/participations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json() as { participationId?: string; message?: string };
      if (!response.ok || !data.participationId) throw new Error(data.message ?? "참여를 저장하지 못했습니다.");
      setParticipationId(data.participationId);
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "참여를 저장하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (participationId) {
    return (
      <section className="wizard-card wizard-finish" aria-labelledby="event-complete-title">
        <div className="finish-star" aria-hidden="true">✦</div>
        <p className="eyebrow">STARDUST SAVED</p>
        <h1 id="event-complete-title">소원이 별자리에 닿았어요</h1>
        <p>행운 카드와 쿠폰을 안전하게 보관했어요. 다음 화면에서 특별한 혜택을 만나보세요.</p>
        <span className="participation-reference">참여 번호 {participationId.slice(0, 8).toUpperCase()}</span>
      </section>
    );
  }

  const headline = initialSign && selectedSign
    ? `${selectedSign.koreanName}의 별빛이 도착했어요`
    : "나의 별자리를 찾아볼까요?";

  return (
    <section className="wizard-card" aria-labelledby="event-title">
      <div className="ambient-stars" aria-hidden="true">
        {stars.map((star) => <i className={`star star-${star}`} key={star} />)}
      </div>
      <header className="wizard-header">
        <p className="eyebrow">ZODIAC WISH EVENT</p>
        <div className="wizard-progress" aria-label={`진행 단계 ${step}/4`}><span>{step}</span><span>/4</span></div>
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
                return <button className="zodiac-choice" data-selected={selected || undefined} key={sign.slug} onClick={() => setField("sign", sign.slug)} role="radio" aria-checked={selected} style={{ "--sign-color": sign.accentColor } as CSSProperties} type="button"><span aria-hidden="true">✦</span><strong>{sign.koreanName}</strong><small>{sign.dateRange}</small></button>;
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="wizard-panel guidance-panel" aria-labelledby="guidance-title">
            <span className="guidance-orbit" aria-hidden="true">✦</span>
            <p className="eyebrow">{selectedSign?.koreanName ?? "YOUR SIGN"}</p>
            <h2 id="guidance-title">별빛이 건네는 오늘의 안내</h2>
            <p className="fortune">“{selectedSign?.fortune ?? "당신의 별빛이 좋은 방향을 비춰 줄 거예요."}”</p>
            <div className="benefit-note"><strong>참여하면 받을 수 있어요</strong><span>나만의 행운 카드와 매장에서 쓸 수 있는 특별 쿠폰</span></div>
          </div>
        )}

        {step === 3 && (
          <div className="wizard-panel" aria-labelledby="wish-title">
            <h2 id="wish-title">별에게 전할 소원을 적어 주세요</h2>
            <p className="panel-copy">짧고 선명한 한마디가 좋아요.</p>
            <div className="wish-examples" aria-label="소원 예시"><span>예시</span><button type="button" onClick={() => setField("wish", "오늘도 건강하고 웃는 하루")}>오늘도 건강하고 웃는 하루</button><button type="button" onClick={() => setField("wish", "소중한 사람과 행복한 시간")}>소중한 사람과 행복한 시간</button></div>
            <label className="wish-field" htmlFor="wish"><span className="sr-only">소원</span><textarea id="wish" value={draft.wish} maxLength={40} onChange={(event) => setField("wish", event.target.value)} placeholder="별에게 전할 나의 소원" rows={3} /><small><strong>{draft.wish.length}</strong>/40</small></label>
            <div className="consent-boxes">
              <label><input type="checkbox" checked={draft.requiredConsent} onChange={(event) => setField("requiredConsent", event.target.checked)} /><span><strong>[필수] 이벤트 참여 및 카드·쿠폰 발급 동의</strong><small>소원 카드와 쿠폰을 만들고 보관하는 데 필요해요.</small></span></label>
              <label><input type="checkbox" checked={draft.optionalConsent} onChange={(event) => setField("optionalConsent", event.target.checked)} /><span><strong>[선택] 다음 이벤트 소식 받기</strong><small>동의하지 않아도 이벤트에 참여할 수 있어요.</small></span></label>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="wizard-panel identity-panel" aria-labelledby="identity-title">
            <h2 id="identity-title">마지막으로, 내 혜택을 보관할게요</h2>
            <p className="panel-copy">인증하면 발급된 행운 카드와 쿠폰을 나중에도 다시 찾을 수 있어요.</p>
            {isAuthenticated ? <div className="auth-complete" role="status">✓ 인증이 완료되었어요. 이제 소원을 별자리에 보낼 수 있어요.</div> : <>
              <a className="kakao-button" href="/api/auth/kakao/start">카카오로 내 혜택 보관하기</a>
              <div className="demo-auth"><strong>행사 시연용 계정</strong><p>아래 계정은 화면을 체험하기 위한 시연용입니다. 실제 회원 가입이 아닙니다.</p><div>{demoPersonas.map((persona) => <button type="button" key={persona.id} disabled={isSubmitting} onClick={() => authenticateDemo(persona.id)}>{persona.label}</button>)}</div></div>
            </>}
          </div>
        )}
      </div>

      {error && <p className="wizard-error" role="alert">{error}</p>}
      <footer className="wizard-actions">
        {step > 1 && <button className="back-button" type="button" onClick={() => { setStep((current) => current - 1); setError(""); }}>이전</button>}
        {step < 4 ? <button className="primary-action" type="button" onClick={moveNext}>다음 <span aria-hidden="true">→</span></button> : <button className="primary-action" type="button" onClick={submitParticipation} disabled={isSubmitting || !isAuthenticated}>{isSubmitting ? "별빛을 모으는 중" : "소원 별자리에 보내기"} <span aria-hidden="true">✦</span></button>}
      </footer>
    </section>
  );
}
