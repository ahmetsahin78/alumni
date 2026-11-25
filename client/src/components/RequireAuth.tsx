"use client";

/**
 * Sayfa koruması (client tarafındaki "auth middleware").
 *   giriş yok          -> /login?next=<bu sayfa>
 *   rol uygun değil    -> 403 kartı (sunucu da aynı isteği 403 ile reddeder)
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROLE_LABEL, Role, useAuth } from "@/lib/auth";

export default function RequireAuth({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname || "/")}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) {
    return (
      <div className="card card-pad text-sm text-muted" role="status">
        Oturum kontrol ediliyor…
      </div>
    );
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <section className="card card-pad max-w-[560px]" aria-labelledby="forbidden-title">
        <p className="text-sm text-muted">403 · Yetki yok</p>
        <h1 id="forbidden-title" className="mt-1 text-[24px] font-bold text-ink">
          Bu sayfa senin rolün için kapalı.
        </h1>
        <p className="mt-2 text-[15px] text-ink">
          Rolün: <span className="pill-neutral">{ROLE_LABEL[user.role]}</span>. Gereken:{" "}
          {roles.map((r) => ROLE_LABEL[r]).join(" ya da ")}.
        </p>
        <div className="mt-5 flex gap-2">
          <Link href="/me" className="btn-primary">
            Profilime dön
          </Link>
          <Link href="/" className="btn-secondary">
            Ana sayfa
          </Link>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
