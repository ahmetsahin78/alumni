"use client";

/**
 * Şifremi unuttum (/forgot-password)
 *   POST /api/auth/forgot-password { email }
 * Sunucu, hesap olsun olmasın aynı cevabı verir; hesap varsa Mailtrap üzerinden sıfırlama bağlantısı gider.
 */
import Link from "next/link";
import { useState } from "react";
import Mark from "@/components/Mark";
import AuthAside from "@/components/AuthAside";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setSent(res.data?.message || "Bağlantı gönderildi.");
    } catch (err: any) {
      const d = err.response?.data;
      setError(d?.fields?.email || d?.message || d?.error || "Sunucuya ulaşılamadı. Biraz sonra tekrar dene.");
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
          <h1 className="text-[26px] font-bold leading-tight text-ink">Şifreni mi unuttun?</h1>
          <p className="mt-1 text-sm text-muted">E-posta adresini yaz, sana yeni şifre belirleme bağlantısı gönderelim.</p>

          {sent ? (
            <div className="mt-5 space-y-4">
              <div role="status" className="alert alert-success">
                {sent}
              </div>
              <p className="text-sm text-ink">
                Bağlantı 30 dakika geçerli ve tek kullanımlık. E-posta gelmediyse istenmeyen klasörüne bak ya da tekrar iste.
              </p>
              <button type="button" className="btn-secondary w-full" onClick={() => setSent("")}>
                Tekrar gönder
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              {error && (
                <div role="alert" className="alert alert-error">
                  {error}
                </div>
              )}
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
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Gönderiliyor…" : "Sıfırlama bağlantısı gönder"}
              </button>
            </form>
          )}
        </div>
        <p className="mt-5 text-center text-sm text-muted">
          Şifreni hatırladın mı?{" "}
          <Link href="/login" className="font-medium text-accent hover:underline">
            Giriş yap
          </Link>
        </p>
      </div>
      <AuthAside />
    </div>
  );
}
