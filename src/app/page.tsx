import type { CSSProperties } from "react";
import Link from "next/link";
import { ZODIAC_SIGNS } from "@/features/zodiac/catalog";
import { zodiacQrDataUrl } from "@/features/zodiac/qr";
import { SiteFooter } from "@/app/site-footer";

const demos = [
  { href: "/event", title: "방문자 이벤트", description: "별자리를 고르고 나만의 행운 카드를 받아보세요." },
  { href: "/store/seoul-garden", title: "매장 쿠폰 확인", description: "쿠폰을 확인하고 매장에서 혜택을 사용하세요." },
  { href: "/admin", title: "관리자 데모", description: "이벤트 참여와 쿠폰 현황을 확인하세요." },
];

const QR_ITEMS_PER_ROW = 4;

export const runtime = "nodejs";

export default async function HomePage() {
  const origin = process.env.APP_ORIGIN ?? "https://zodiac.devfor.link";
  const zodiacQrs = await Promise.all(ZODIAC_SIGNS.map(async (sign) => {
    const url = new URL("/event", origin);
    url.searchParams.set("sign", sign.slug);
    return { sign, url: url.toString(), image: await zodiacQrDataUrl(url.toString(), sign) };
  }));
  const zodiacQrRows = Array.from(
    { length: Math.ceil(zodiacQrs.length / QR_ITEMS_PER_ROW) },
    (_, rowIndex) => zodiacQrs.slice(rowIndex * QR_ITEMS_PER_ROW, (rowIndex + 1) * QR_ITEMS_PER_ROW),
  );

  return (
    <main className="landing-shell">
      <section className="landing-card" aria-labelledby="landing-title">
        <aside className="demo-notice" aria-label="데모 안내">
          <span aria-hidden="true">DEMO</span>
          <div>
            <strong>테스트용 데모 페이지입니다</strong>
            <p>화면과 데이터는 제안 검토를 위한 예시이며 실제 행사·쿠폰으로 사용할 수 없습니다.</p>
          </div>
        </aside>
        <p className="eyebrow">ZODIAC EVENT</p>
        <h1 id="landing-title">별이 알려주는 오늘의 행운</h1>
        <p className="intro">나의 별자리와 소원을 선택하고 특별한 이벤트 혜택을 만나보세요.</p>
        <section className="zodiac-qr-section" aria-labelledby="zodiac-qr-title">
          <p className="eyebrow">ON-SITE QR KIT</p>
          <h2 id="zodiac-qr-title">별자리 현장 QR 12종</h2>
          <p>인쇄할 QR을 저장하거나 휴대폰으로 스캔해 별자리별 참여 화면을 확인하세요.</p>
          <div className="zodiac-qr-grid">
            {zodiacQrRows.map((row, rowIndex) => (
              <div className="zodiac-qr-row" role="list" aria-label={`별자리 QR ${rowIndex + 1}행`} key={rowIndex}>
                {row.map(({ sign, url, image }) => (
                  <article className="zodiac-qr-card" role="listitem" key={sign.slug} style={{ "--qr-accent": sign.accentColor } as CSSProperties}>
                    <a className="zodiac-qr-open" href={url} aria-label={`${sign.koreanName} 이벤트 열기`}>
                      {/* Generated data URL is the final downloadable QR image. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image} width="720" height="720" alt={`${sign.koreanName} 현장 진입 QR`} />
                    </a>
                    <div><strong>{sign.koreanName}</strong><span>{sign.dateRange}</span></div>
                    <a className="zodiac-qr-download" href={image} download={`zodiac-${sign.slug}-qr.png`} aria-label={`${sign.koreanName} QR PNG 저장`}>PNG 저장</a>
                  </article>
                ))}
              </div>
            ))}
          </div>
        </section>
        <nav className="landing-demo-nav" aria-label="데모 선택">
          <ul className="demo-links">
            {demos.map((demo) => (
              <li key={demo.href}>
                <a href={demo.href}>
                  <strong>{demo.title}</strong>
                  <span>{demo.description}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <aside className="demo-access" aria-label="데모 접속 정보">
          <div>
            <span>STORE DEMO</span>
            <strong>서울 별빛정원점</strong>
            <code>PIN 261112</code>
            <Link href="/store/seoul-garden" aria-label="매장 데모 열기">매장 화면 열기</Link>
          </div>
          <div>
            <span>ADMIN DEMO</span>
            <strong>admin@zodiac-event.local</strong>
            <code>StarDemo2026!</code>
            <Link href="/admin" aria-label="관리자 데모 열기">관리자 화면 열기</Link>
          </div>
          <p>공개 테스트 전용 정보이며 실제 운영 계정과 분리됩니다.</p>
        </aside>
        <SiteFooter />
      </section>
    </main>
  );
}
