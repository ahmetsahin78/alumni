"use client";

/**
 * Yeni şifre belirle (/reset-password?token=...)
 * E-postadaki bağlantı buraya gelir.
 *   POST /api/auth/reset-password { token, password }
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import Mark from "@/components/Mark";
import AuthAside from "@/components/AuthAside";
import { api } from "@/lib/api";

export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [done, setDone] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") ?? "");
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldError("");
    if (password !== confirm) {
      setFieldError("Şifreler aynı değil.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/reset-password", { token, password });
      setDone(res.data?.message || "Şifren değişti.");
    } catch (err: any) {
      const d = err.response?.data;
      if (d?.fields?.password) setFieldError(d.fields.password);
      else setError(d?.fields?.token || d?.message || d?.error || "Sunucuya ulaşılamadı. Biraz sonra tekrar dene.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 grid w-full gap-gap lg:grid-cols-[420px_1fr]">
      <div className="mx-auto w-full max-w-[420px]">
        <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
          <Mark size={28} />
          <span className="text-[17px] font-semibold text-ink">AlumniTrack</span>
        </div>
        <div className="card card-pad">
          <h1 className="text-[26px] font-bold leading-tight text-ink">Yeni şifre belirle</h1>

          {token === "" ? (
            <div className="mt-5 space-y-4">
              <div role="alert" className="alert alert-error">
                Bu sayfa e-postadaki bağlantıyla açılmalı. Bağlantıda sıfırlama kodu yok.
              </div>
              <Link href="/forgot-password" className="btn-secondary w-full">
                Yeni bağlantı iste
              </Link>
            </div>
          ) : done ? (
            <div className="mt-5 space-y-4">
              <div role="status" className="alert alert-success">
                {done}
              </div>
              <Link href="/login" className="btn-primary w-full">
                Giriş yap
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <p className="text-sm text-muted">Bağlantı tek kullanımlık. Yeni şifreni iki kez yaz.</p>
              {error && (
                <div role="alert" className="alert alert-error">
                  {error}{" "}
                  <Link href="/forgot-password" className="font-medium underline">
                    Yeni bağlantı iste
                  </Link>
                </div>
              )}
              <div>
                <label htmlFor="password" className="label">
                  Yeni şifre
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={`pw-hint${fieldError ? " pw-error" : ""}`}
                />
                <p id="pw-hint" className="hint">
                  En az 8 karakter; en az bir harf ve bir rakam.
                </p>
              </div>
              <div>
                <label htmlFor="confirm" className="label">
                  Yeni şifre (tekrar)
                </label>
                <input
                  id="confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="input"
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? "pw-error" : undefined}
                />
                {fieldError && (
                  <p id="pw-error" className="field-error">
                    {fieldError}
                  </p>
                )}
              </div>
              <button type="submit" disabled={loading || token === null} className="btn-primary w-full">
                {loading ? "Kaydediliyor…" : "Şifreyi değiştir"}
              </button>
            </form>
          )}
        </div>
      </div>
      <AuthAside />
    </div>
  );
}
