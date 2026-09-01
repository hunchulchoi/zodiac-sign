import { ResultCardActions } from "./result-card-actions";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ANONYMOUS_SESSION_COOKIE } from "@/features/identity/anonymous-session";
import { IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { identityFromCookieValues } from "@/features/identity/request-identity";
import type { ResultCard } from "@/features/cards/service";
import { SiteFooter } from "@/app/site-footer";

export const dynamic = "force-dynamic";

type ResultPageProps = { params: Promise<{ id: string }> };

export default async function ResultPage({ params }: ResultPageProps) {
  const { id } = await params;
  const cookieStore = await cookies();
  const identity = await identityFromCookieValues(
    cookieStore.get(IDENTITY_SESSION_COOKIE)?.value,
    cookieStore.get(ANONYMOUS_SESSION_COOKIE)?.value,
  );
  if (!identity) redirect("/event?restoreInvalid=1");
  const { ensureResultCard } = await import("@/features/cards/service");
  let card: ResultCard;
  try {
    card = await ensureResultCard(id, identity.identityKey);
  } catch { redirect("/event?restoreInvalid=1"); }
  const { getOwnedCouponStatus } = await import("@/features/coupons/service");
  const couponStatus = await getOwnedCouponStatus(id, identity.identityKey).catch(() => null);
  const imageUrl = `/api/participations/${id}/card/image`;

  return (
    <main className="result-shell">
      <section className="result-card-screen" aria-labelledby="result-title">
        <div className="result-stars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <p className="eyebrow">YOUR STARDUST RESULT</p>
        <h1 id="result-title">소원이 별빛이 되었어요</h1>
        <p className="result-intro">나만의 행운 카드를 저장하고, 바로 이어지는 쿠폰 혜택도 받아 보세요.</p>
        {card.status === "READY" ? (
          <div className="card-reveal">
            {/* External S3 URL must remain downloadable without image optimization. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="별자리 결과 카드" />
            <span aria-hidden="true" />
          </div>
        ) : <div className="card-loading" role="status"><span aria-hidden="true">✦</span>별빛 카드를 준비하고 있어요</div>}
        <ResultCardActions participationId={id} imageUrl={imageUrl} failed={card.status === "FAILED"} couponRedeemed={couponStatus === "REDEEMED"} />
        <aside className="instagram-guide"><strong>인스타그램에 별빛을 남겨 보세요</strong><p>카드를 저장한 뒤 해시태그를 복사해 게시물이나 스토리에 붙여 넣어 주세요.</p></aside>
      </section>
    </main>
  );
}
