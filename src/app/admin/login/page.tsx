import { AdminLoginForm } from "./login-form";

export default function AdminLoginPage() {
  return (
    <main className="admin-shell admin-login-shell">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <p className="eyebrow">ZODIAC EVENT ADMIN</p>
        <h1 id="admin-login-title">운영 현황 로그인</h1>
        <p>승인된 브랜드 운영팀 계정으로 접속해 주세요.</p>
        <AdminLoginForm />
      </section>
    </main>
  );
}
