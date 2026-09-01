"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Camera, Download, Ticket } from "lucide-react";
import { copyTextWithFallback, downloadBlob } from "./client-actions";

const caption = "나의 별자리 소원 카드가 도착했어요 ✦\n#별자리소원이벤트 #오늘의별빛 #나만의행운카드";

export function ResultCardActions({ participationId, imageUrl, failed, couponRedeemed }: { participationId: string; imageUrl?: string | null; failed: boolean; couponRedeemed: boolean }) {
  const [notice, setNotice] = useState("");
  const [retrying, setRetrying] = useState(false);

  async function loadCard() {
    if (!imageUrl) return;
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error();
    return response.blob();
  }

  async function saveCard() {
    try {
      const blob = await loadCard();
      if (!blob) return;
      downloadBlob(blob, "zodiac-wish-card.png");
    } catch {
      setNotice("카드를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
  }

  async function shareOnInstagram() {
    const copied = await copyTextWithFallback(caption);
    setNotice(copied
      ? "해시태그가 복사되었어요. 인스타그램에서 붙여넣기 해주세요."
      : "해시태그를 복사하지 못했어요. 공유 후 직접 입력해 주세요.");
    try {
      const blob = await loadCard();
      if (!blob) return;
      const file = new File([blob], "zodiac-wish-card.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption, title: "나의 별자리 소원 카드" });
      } else {
        downloadBlob(blob, "zodiac-wish-card.png");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setNotice("공유창을 열지 못했어요. 카드를 저장한 뒤 인스타그램에서 직접 공유해 주세요.");
      }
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
    <button className="result-save" type="button" onClick={saveCard}>
      <Download className="action-icon" data-icon="download" aria-hidden="true" strokeWidth={2.2} />
      카드 저장하기
    </button>
    <p className="save-guide"><span aria-hidden="true">☝</span> 저장이 안 되면 이미지를 길게 눌러 주세요.</p>
    {couponRedeemed
      ? <p className="coupon-cta is-complete" role="status">현장 쿠폰 사용 완료</p>
      : <Link className="coupon-cta" href={`/event/coupon/${participationId}`}>
        <Ticket className="action-icon" data-icon="ticket" aria-hidden="true" strokeWidth={2.2} />
        현장 쿠폰 받기
      </Link>}
    <button className="instagram-action" type="button" onClick={shareOnInstagram}>
      <Camera className="action-icon" data-icon="instagram" aria-hidden="true" strokeWidth={2.2} />
      인스타그램 공유하기
    </button>
    {notice && <p className="copy-toast" role="status">{notice}</p>}
  </section>;
}
