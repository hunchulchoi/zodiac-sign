import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { IDENTITY_SESSION_COOKIE, readIdentitySession } from "@/features/identity/demo-session";
import { issueCoupon } from "@/features/coupons/service";

export const dynamic = "force-dynamic";

export default async function CouponPage({ params }: { params: Promise<{ participationId: string }> }) {
  const { participationId } = await params;
  const identity = await readIdentitySession((await cookies()).get(IDENTITY_SESSION_COOKIE)?.value);
  if (!identity) redirect("/event");

  let result: Awaited<ReturnType<typeof issueCoupon>>;
  try { result = await issueCoupon(participationId, identity.identityKey); }
  catch { notFound(); }

  return <main className="coupon-shell">
    <div className="coupon-stars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <section className="coupon-ticket" aria-labelledby="coupon-title">
      <p className="eyebrow">STARDUST COUPON</p>
      <h1 id="coupon-title">{result.created ? "별빛 쿠폰이 도착했어요" : "내 쿠폰을 다시 불러왔어요"}</h1>
      <p>참여 매장에서 주문할 때 직원에게 아래 코드를 보여 주세요.</p>
      <div className="coupon-code" data-testid="coupon-code" aria-label={`쿠폰 코드 ${result.coupon.code}`}>{result.coupon.code}</div>
      <dl className="coupon-meta"><div><dt>상태</dt><dd>{result.coupon.status === "ISSUED" ? "사용 가능" : "사용 완료"}</dd></div><div><dt>발급일</dt><dd>{new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" }).format(result.coupon.issuedAt)}</dd></div></dl>
      <p className="coupon-warning">쿠폰은 1인 1회 발급되며 사용 완료 후 다시 사용할 수 없습니다.</p>
      <Link className="secondary-link" href={`/event/result/${participationId}`}>내 결과 카드 다시 보기</Link>
    </section>
  </main>;
}
