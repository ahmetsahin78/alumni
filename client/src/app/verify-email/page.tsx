"use client";

/**
 * E-posta doğrulama (/verify-email?token=...) — kayıt e-postasındaki bağlantı buraya gelir.
 *   POST /api/auth/verify-email { token }
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ResendVerification from "@/components/ResendVerification";
import { api } from "@/lib/api";

export default function VerifyEmailPage() {
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const started = useRef(false); // token tek kullanımlık: istek yalnızca bir kez gitsin

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    api
      .post("/auth/verify-email", { token })
      .then((res) => {
        setState("ok");
        setMessage(res.data.message);
      })
      .catch((err) => {
        const d = err.response?.data;
        setState("error");
        setMessage(d?.fields?.token || d?.error || "Sunucuya ulaşılamadı. Bağlantıyı biraz sonra tekrar aç.");
      });
  }, []);

  return (
    <div className="mx-auto mt-8 w-full max-w-[420px]">
      <div className="card card-pad">
        <h1 className="text-[26px] font-bold leading-tight text-ink">E-posta doğrulama</h1>
        {state === "loading" && (
          <p role="status" className="mt-5 text-sm text-muted">
            Doğrulanıyor…
          </p>
        )}
        {state === "ok" && (
          <div className="mt-5 space-y-4">
            <div role="status" className="alert alert-success">
              {message}
            </div>
            <Link href="/login" className="btn-primary w-full">
              Giriş yap
            </Link>
          </div>
        )}
        {state === "error" && (
          <div className="mt-5">
            <div role="alert" className="alert alert-error">
              {message}
            </div>
            <label htmlFor="email" className="label mt-5">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@istanbul.edu.tr"
            />
            <ResendVerification email={email} />
          </div>
        )}
      </div>
    </div>
  );
}
