import Link from "next/link";
import { DemoResetTrigger } from "./demo-reset-trigger";

type SiteFooterProps = {
  hideNav?: boolean;
  testMode?: boolean;
};

export function SiteFooter({ hideNav = false, testMode = process.env.MVP_TEST_MODE === "true" }: SiteFooterProps) {
  return (
    <footer className={`site-footer${hideNav ? " is-minimal" : ""}`} role="contentinfo" aria-label="사이트 푸터">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <div className="site-footer-logo">
            <span className="site-footer-sparkle" aria-hidden="true">✦</span>
            <strong>별자리 이벤트</strong>
            <span className="site-footer-tag">ZODIAC EVENT</span>
          </div>
          <p className="site-footer-desc">
            별들이 건네는 오늘의 <DemoResetTrigger enabled={testMode} /> 확인하고, 소원을 별빛 카드로 간직해 보세요.
          </p>
        </div>

        {!hideNav && (
          <nav className="site-footer-nav" aria-label="푸터 주요 링크">
            <div className="site-footer-links-group">
              <span className="site-footer-nav-title">이벤트 바로가기</span>
              <ul>
                <li><Link href="/event">별자리 이벤트 참여</Link></li>
                <li><Link href="/#zodiac-qr-title">12종 현장 QR 키트</Link></li>
              </ul>
            </div>
            <div className="site-footer-links-group">
              <span className="site-footer-nav-title">데모 및 관리</span>
              <ul>
                <li><Link href="/store/seoul-garden">매장 직원 확인 화면</Link></li>
                <li><Link href="/admin">관리자 통계 콘솔</Link></li>
              </ul>
            </div>
          </nav>
        )}
      </div>

      <div className="site-footer-bottom">
        <p className="site-footer-notice">
          본 사이트는 이벤트 및 프로모션 검토를 위한 인터랙티브 데모 시스템입니다.
        </p>
        <p className="site-footer-copy">
          © 2026 ZODIAC EVENT. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
