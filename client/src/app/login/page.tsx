"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Mark from "@/components/Mark";
import AuthAside from "@/components/AuthAside";
import { api } from "@/lib/api";

type FieldErrors = Record<string, string>;

const DEMO_ACCOUNTS = [
  { label: "Yönetici", email: "admin@istanbul.edu.tr" },
  { label: "Mezun (Ahmet)", email: "alumni.ahmet@istanbul.edu.tr" },
  { label: "Öğrenci (Can)", email: "student.can@istanbul.edu.tr" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setSuccess("");
    setLoading(true);

    try {
      const res = await api.post("/auth/login", { email, password });
      if (res.data?.data?.token) {
        localStorage.setItem("alumni_token", res.data.data.token);
        localStorage.setItem("alumni_user", JSON.stringify(res.data.data.user));
        setSuccess("Giriş yapıldı. Seni yönlendiriyoruz…");
        setTimeout(() => {
          if (res.data.data.user.role === "ADMIN") {
            router.push("/admin");
          } else {
            router.push("/alumni");
          }
        }, 1000);
      }
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.fields && typeof data.fields === "object") setFieldErrors(data.fields);
      setError(data?.message || "Giriş yapılamadı. E-posta ve şifreni kontrol et.");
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
            <label htmlFor="password" className="label">
              Şifre
            </label>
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
