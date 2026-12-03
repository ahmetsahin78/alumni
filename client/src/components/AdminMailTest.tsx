"use client";

/**
 * Yönetim paneli -> E-posta testi
 *   GET  /api/admin/mail/status  -> aktif sağlayıcı (mailtrap / console)
 *   POST /api/admin/mail/test    -> { to } test e-postası
 */
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface MailStatus {
  provider: string;
  configured: boolean;
  mailtrapConfigured: boolean;
  from: string;
}

export default function AdminMailTest() {
  const { user } = useAuth();
  const [status, setStatus] = useState<MailStatus | null>(null);
  const [to, setTo] = useState(user?.email ?? "");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    api
      .get("/admin/mail/status")
      .then((res) => setStatus(res.data.data))
      .catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    if (user?.email && !to) setTo(user.email);
  }, [user, to]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try {
      const res = await api.post("/admin/mail/test", { to });
      setResult({ type: "success", text: res.data.message });
    } catch (err: any) {
      const d = err.response?.data;
      setResult({ type: "error", text: d?.fields?.to || d?.message || d?.error || "Gönderilemedi." });
    } finally {
      setSending(false);
    }
  };

  const isMailtrap = status?.provider === "mailtrap";

  return (
    <section aria-labelledby="mail-title" className="card card-pad">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="mail-title" className="section-title">
          E-posta testi
        </h2>
        {status && (
          <span className={isMailtrap ? "pill-positive" : "pill-warning"}>
            {isMailtrap ? "Mailtrap bağlı" : "Mailtrap ayarlı değil · terminale yazılıyor"}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">
        {isMailtrap
          ? `E-postalar Mailtrap test gelen kutusuna düşer. Gönderen: ${status?.from}`
          : "server/.env dosyasına MAILTRAP_USER ve MAILTRAP_PASS eklenince e-postalar Mailtrap'e gider. Şimdilik sunucu terminaline yazılıyor."}
      </p>

      <form onSubmit={send} className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-[260px] flex-1">
          <label htmlFor="mail-to" className="label">
            Alıcı
          </label>
          <input
            id="mail-to"
            type="email"
            required
            className="input"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary" disabled={sending}>
          {sending ? "Gönderiliyor…" : "Test e-postası gönder"}
        </button>
      </form>

      {result && (
        <div role={result.type === "error" ? "alert" : "status"} className={`alert alert-${result.type} mt-3`}>
          {result.text}
        </div>
      )}
    </section>
  );
}
