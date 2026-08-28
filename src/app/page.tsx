const demos = [
  { href: "/event", title: "방문자 이벤트", description: "별자리를 고르고 나만의 행운 카드를 받아보세요." },
  { href: "/store/seoul-garden", title: "매장 쿠폰 확인", description: "쿠폰을 확인하고 매장에서 혜택을 사용하세요." },
  { href: "/admin", title: "관리자 데모", description: "이벤트 참여와 쿠폰 현황을 확인하세요." },
];

export default function HomePage() {
  return (
    <main className="landing-shell">
      <section className="landing-card" aria-labelledby="landing-title">
        <p className="eyebrow">ZODIAC EVENT</p>
        <h1 id="landing-title">별이 알려주는 오늘의 행운</h1>
        <p className="intro">나의 별자리와 소원을 선택하고 특별한 이벤트 혜택을 만나보세요.</p>
        <nav aria-label="데모 선택">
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
      </section>
    </main>
  );
}
