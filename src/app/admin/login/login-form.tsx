"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
    }).catch(() => undefined);
    setPending(false);
    if (!response?.ok) {
      const body = await response?.json().catch(() => undefined);
      setMessage(body?.message ?? "로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form className="admin-login-form" onSubmit={submit}>
      <label>이메일<input name="email" type="email" autoComplete="username" required /></label>
      <label>비밀번호<input name="password" type="password" autoComplete="current-password" minLength={8} required /></label>
      <button type="submit" disabled={pending}>{pending ? "확인 중…" : "관리자 로그인"}</button>
      <p className="form-message" role="alert" aria-live="polite">{message}</p>
    </form>
  );
}
