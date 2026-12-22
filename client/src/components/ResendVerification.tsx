"use client";

import { useState } from "react";
import { api } from "@/lib/api";

/** "Bağlantıyı tekrar gönder" — kayıt sonrası ve doğrulanmamış girişte. */
export default function ResendVerification({ email }: { email: string }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const resend = async () => {
    setLoading(true);
    try {
      const res = await api.post("/auth/resend-verification", { email });
      setText(res.data.message);
    } catch (err: any) {
      const d = err.response?.data;
      setText(d?.fields?.email || d?.error || "Sunucuya ulaşılamadı. Biraz sonra tekrar dene.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-3 space-y-2">
      <button type="button" className="btn-secondary w-full" disabled={loading || !email} onClick={resend}>
        {loading ? "Gönderiliyor…" : "Bağlantıyı tekrar gönder"}
      </button>
      <p role="status" className="text-sm text-muted">
        {text}
      </p>
    </div>
  );
}
