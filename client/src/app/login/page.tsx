"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Mark from "@/components/Mark";
import AuthAside from "@/components/AuthAside";
import ResendVerification from "@/components/ResendVerification";
import { api } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";

type FieldErrors = Record<string, string>;

/** Seed hesapları (şifre: Password123!) — her rolden bir tane */
const DEMO_ACCOUNTS = [
  { label: "Yönetici (Ahmet Şahin)", email: "ahmet.sahin@istanbul.edu.tr" },
  { label: "Akademisyen", email: "emre.akadal@istanbul.edu.tr" },
  { label: "Mezun (Elif)", email: "elif.kaya@istanbul.edu.tr" },
  { label: "Öğrenci (Can)", email: "can.ozturk@istanbul.edu.tr" },
];

/** ?next=/... yalnızca site içi bir yol olabilir (açık yönlendirme yok). */
function safeNext(): string | null {
  if (typeof window === "undefined") return null;
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [unverified, setUnverified] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("out")) setSuccess("Çıkış yaptın. Görüşmek üzere.");
    else if (q.get("next")) setError("Bu sayfayı görmek için giriş yapmalısın.");
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSuccess("");
    setUnverified(false);
    setLoading(true);

    try {
      const res = await api.post("/auth/login", { email, password });
      if (res.data?.data?.token) {
        const { token, user } = res.data.data;
        signIn(token, user);
        setSuccess("Giriş yapıldı. Seni yönlendiriyoruz…");
        router.push(safeNext() ?? homeFor(user.role));
      }
    } catch (err: any) {
      const data = err.response?.data;
      setUnverified(err.response?.status === 403);
      if (data?.fields && typeof data.fields === "object") setFieldErrors(data.fields);
      setError(
        data?.fields
          ? "Bilgilerini kontrol et."
          : data?.message || data?.error || "Sunucuya ulaşılamadı. Biraz sonra tekrar dene."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password123!");
  };

  return (
    <div className="mt-8 grid w-full gap-gap lg:grid-cols-[420px_1fr]">
      <div className="mx-auto w-full max-w-[420px]">
      <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
        <Mark size={28} />
        <span className="text-[17px] font-semibold text-ink">AlumniTrack</span>
      </div>

      <div className="card card-pad">
        <h1 className="text-[26px] font-bold leading-tight text-ink">Giriş yap</h1>
        <p className="mt-1 text-sm text-muted">İstanbul Üniversitesi Mezun Ağı hesabınla devam et.</p>

        {error && (
          <div role="alert" className="alert alert-error mt-5">
            {error}
          </div>
        )}
        {unverified && <ResendVerification email={email} />}
        {success && (
          <div role="status" className="alert alert-success mt-5">
            {success}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div>
            <label htmlFor="email" className="label">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@istanbul.edu.tr"
              className="input"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
            />
            {fieldErrors.email && (
              <p id="email-error" className="field-error">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="password" className="label">
                Şifre
              </label>
              <Link href="/forgot-password" className="text-[13px] text-accent hover:underline">
                Şifremi unuttum
              </Link>
            </div>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
            />
            {fieldErrors.password && (
              <p id="password-error" className="field-error">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Giriş yapılıyor…" : "Giriş yap"}
          </button>
        </form>

        <section aria-labelledby="demo-baslik" className="mt-6 border-t border-rule pt-4">
          <h2 id="demo-baslik" className="text-[13px] font-medium text-ink">
            Demo hesapları
          </h2>
          <p className="hint">Birini seçince e-posta ve şifre doldurulur.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => handleQuickLogin(d.email)}
                className="btn-secondary btn-sm"
              >
                {d.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      <p className="mt-5 text-center text-sm text-muted">
        Hesabın yok mu?{" "}
        <Link href="/register" className="font-medium text-accent hover:underline">
          Kayıt ol
        </Link>
      </p>
      </div>
      <AuthAside />
    </div>
  );
}
