"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

export function AuthForm({ mode, requireInvite = false }: { mode: "login" | "register"; requireInvite?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const data = new FormData(e.currentTarget);
    const payload: Record<string, string> = {
      username: String(data.get("username") ?? ""),
      password: String(data.get("password") ?? ""),
    };
    if (isRegister && requireInvite) payload.inviteCode = String(data.get("inviteCode") ?? "");

    try {
      const res = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Bir hata oluştu. Lütfen tekrar dene.");
    } catch {
      setError("Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-card">
      <span className="wordmark">QUICKBALL</span>
      <div className="auth-title">
        <h1>{isRegister ? "Hesap oluştur" : "Giriş yap"}</h1>
        <p>{isRegister ? "Kartlarını topla, takımını kur." : "Takımına geri dön."}</p>
      </div>
      <form className="panel form" onSubmit={onSubmit} noValidate>
        {error ? (
          <div className="form-error" role="alert">
            {error}
          </div>
        ) : null}
        <Field
          id="username"
          label="Kullanıcı adı"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          hint={isRegister ? "3-20 karakter: harf, rakam ve alt çizgi." : undefined}
        />
        <Field
          id="password"
          label="Şifre"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          required
          hint={isRegister ? "En az 8 karakter." : undefined}
        />
        {isRegister && requireInvite ? (
          <Field id="inviteCode" label="Davet kodu" autoComplete="off" required />
        ) : null}
        <Button variant="primary" type="submit" block disabled={busy}>
          {busy ? "Bekle…" : isRegister ? "Kayıt ol" : "Giriş yap"}
        </Button>
      </form>
      <p className="auth-alt">
        {isRegister ? (
          <>
            Zaten hesabın var mı? <Link href="/login">Giriş yap</Link>
          </>
        ) : (
          <>
            Hesabın yok mu? <Link href="/register">Kayıt ol</Link>
          </>
        )}
      </p>
    </div>
  );
}
