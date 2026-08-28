"use client";

import { useState } from "react";

const caption = "나의 별자리 소원 카드가 도착했어요 ✦\n#별자리소원이벤트 #오늘의별빛 #나만의행운카드";

export function ResultCardActions({ participationId, imageUrl, failed }: { participationId: string; imageUrl?: string | null; failed: boolean }) {
  const [notice, setNotice] = useState("");
  const [retrying, setRetrying] = useState(false);

  async function copyCaption() {
    try {
      await navigator.clipboard?.writeText(caption);
      setNotice("해시태그를 복사했어요. 인스타그램에 붙여 넣어 주세요.");
    } catch {
      setNotice("복사 권한이 없어요. 아래 해시태그를 직접 복사해 주세요: #별자리소원이벤트 #오늘의별빛");
    }
  }

  async function saveOrShare() {
    if (!imageUrl) return;
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      const file = new File([blob], "zodiac-wish-card.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption, title: "나의 별자리 소원 카드" });
        return;
      }
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = "zodiac-wish-card.png";
      link.click();
      await copyCaption();
    } catch {
      setNotice("카드를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
  }

  async function retry() {
    setRetrying(true);
    setNotice("");
    try {
      const response = await fetch(`/api/participations/${participationId}/card`, { method: "POST" });
      if (!response.ok) throw new Error();
      window.location.reload();
    } catch {
      setNotice("카드를 다시 만들지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setRetrying(false);
    }
  }

  if (failed) return <section className="result-retry" aria-live="polite"><p>별빛을 카드에 담는 중 문제가 생겼어요.</p><button type="button" onClick={retry} disabled={retrying}>{retrying ? "다시 만드는 중" : "카드 다시 만들기"}</button>{notice && <p role="status">{notice}</p>}</section>;

  return <section className="result-actions" aria-label="카드 저장 및 다음 단계">
    <button className="result-save" type="button" onClick={saveOrShare}>카드 저장하기 <span aria-hidden="true">↓</span></button>
    <a className="coupon-cta" href={`/event/coupon/${participationId}`}>쿠폰 받고 혜택 이어가기 <span aria-hidden="true">→</span></a>
    <button className="hashtag-action" type="button" onClick={copyCaption}># 해시태그 복사하기</button>
    {notice && <p className="copy-toast" role="status">{notice}</p>}
  </section>;
}
