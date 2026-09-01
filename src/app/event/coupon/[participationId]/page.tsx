import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ANONYMOUS_SESSION_COOKIE } from "@/features/identity/anonymous-session";
import { IDENTITY_SESSION_COOKIE } from "@/features/identity/demo-session";
import { identityFromCookieValues } from "@/features/identity/request-identity";
import { issueCoupon } from "@/features/coupons/service";
import { formatCouponCode } from "@/features/coupons/code";
import QRCode from "qrcode";
import { SiteFooter } from "@/app/site-footer";

export const dynamic = "force-dynamic";

export default async function CouponPage({ params }: { params: Promise<{ participationId: string }> }) {
  const { participationId } = await params;
  const cookieStore = await cookies();
  const identity = await identityFromCookieValues(
    cookieStore.get(IDENTITY_SESSION_COOKIE)?.value,
    cookieStore.get(ANONYMOUS_SESSION_COOKIE)?.value,
  );
  if (!identity) redirect("/event?restoreInvalid=1");

  let result: Awaited<ReturnType<typeof issueCoupon>>;
  try { result = await issueCoupon(participationId, identity.identityKey); }
  catch { redirect("/event?restoreInvalid=1"); }
  const displayCode = formatCouponCode(result.coupon.code);
  const qrDataUrl = await QRCode.toDataURL(result.coupon.code, {
    errorCorrectionLevel: "H",
    margin: 1,
    width: 240,
    color: { dark: "#11162F", light: "#FFFDF6" },
  }).catch(() => null);
  const redeemed = result.coupon.status === "REDEEMED";

  return (
    <main className="coupon-shell">
      <div className="coupon-stars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <section className="coupon-ticket" aria-labelledby="coupon-title">
        <p className="eyebrow">STARDUST COUPON</p>
        <p className="staff-check-badge">직원 확인용</p>
        <h1 id="coupon-title">{redeemed ? "현장 쿠폰 사용 완료" : "별빛 쿠폰이 도착했어요"}</h1>
        <p>계산 시 직원에게 보여주세요 · 고객 직접 조작 불필요</p>
        {redeemed && <p className="coupon-complete-badge" role="status">이미 사용 처리된 쿠폰입니다</p>}
        <div className={`coupon-visual${redeemed ? " is-redeemed" : ""}`} data-testid="coupon-visual" aria-describedby={redeemed ? "coupon-complete-description" : undefined}>
        {qrDataUrl && <div className="coupon-qr">
          {/* Generated data URL is already the final QR asset. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrDataUrl} width="240" height="240" alt={redeemed ? "사용 완료된 쿠폰 QR 코드" : "쿠폰 QR 코드"} />
          <span className="coupon-qr-star" aria-hidden="true">★</span>
        </div>}
        <div className="coupon-code" data-testid="coupon-code" aria-label={`쿠폰 코드 ${displayCode}`}>{displayCode}</div>
        </div>
        {redeemed && <p id="coupon-complete-description" className="sr-only">이 QR과 쿠폰 코드는 더 이상 사용할 수 없습니다.</p>}
        <dl className="coupon-meta"><div><dt>상태</dt><dd>{result.coupon.status === "ISSUED" ? "사용 가능" : "사용 완료"}</dd></div><div><dt>발급일</dt><dd>{new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" }).format(result.coupon.issuedAt)}</dd></div></dl>
        <p className="coupon-warning">쿠폰은 1인 1회 발급되며 사용 완료 후 다시 사용할 수 없습니다.</p>
        <Link className="secondary-link" href={`/event/result/${participationId}`}>내 결과 카드 다시 보기</Link>
      </section>
    </main>
  );
}
