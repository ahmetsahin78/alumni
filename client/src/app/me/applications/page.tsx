"use client";

/**
 * Başvurularım (/me/applications) — yalnızca giriş yapan kullanıcının kendi başvuruları.
 *   GET /api/users/:id/applications  (authenticate + selfOrAdmin: başkasınınkini isteyen 403 alır)
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const TYPE_LABEL: Record<string, string> = {
  FULL_TIME: "Tam zamanlı",
  PART_TIME: "Yarı zamanlı",
  INTERNSHIP: "Staj",
  REMOTE: "Uzaktan",
  CONTRACT: "Sözleşmeli",
};

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Değerlendiriliyor", cls: "pill-warning" },
  REVIEWED: { label: "İncelendi", cls: "pill-accent" },
  ACCEPTED: { label: "Kabul edildi", cls: "pill-positive" },
  REJECTED: { label: "Olumsuz", cls: "pill-negative" },
};

interface ApplicationRow {
  id: number;
  status: string;
  createdAt: string;
  job: { id: number; title: string; company: string; location: string | null; type: string };
}

function Applications() {
  const { user } = useAuth();
  const [rows, setRows] = useState<ApplicationRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    api
      .get(`/users/${user.id}/applications`)
      .then((res) => setRows(res.data))
      .catch(() => setError("Başvurular yüklenemedi. Sunucu çalışıyor mu?"));
  }, [user]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Başvurularım</h1>
          <p className="page-sub">Başvurduğun ilanlar ve durumları.</p>
        </div>
        <Link href="/jobs" className="btn-primary">
          İlanlara göz at
        </Link>
      </div>

      {error && (
        <div role="alert" className="alert alert-error mb-gap">
          {error}
        </div>
      )}

      <section className="card overflow-hidden" aria-label="Başvuru listesi">
        {rows === null && !error ? (
          <p className="card-pad text-sm text-muted">Yükleniyor…</p>
        ) : rows && rows.length === 0 ? (
          <div className="card-pad">
            <p className="font-medium text-ink">Henüz bir ilana başvurmadın.</p>
            <p className="mt-1 text-sm text-muted">Mezunların paylaştığı ilanlar seni bekliyor.</p>
            <Link href="/jobs" className="btn-secondary mt-4">
              İlanlara git
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>İlan</th>
                  <th>Tür</th>
                  <th>Durum</th>
                  <th className="num">Başvuru tarihi</th>
                </tr>
              </thead>
              <tbody>
                {(rows ?? []).map((a) => (
                  <tr key={a.id}>
                    <td className="h-16">
                      <span className="font-semibold text-ink">{a.job.title}</span>
                      <span className="block text-[13px] text-muted">
                        {a.job.company} · {a.job.location || "Konum belirtilmedi"}
                      </span>
                    </td>
                    <td>
                      <span className="pill-accent">{TYPE_LABEL[a.job.type] ?? a.job.type}</span>
                    </td>
                    <td>
                      <span className={STATUS[a.status]?.cls ?? "pill-neutral"}>{STATUS[a.status]?.label ?? a.status}</span>
                    </td>
                    <td className="num text-muted">
                      {new Date(a.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default function Page() {
  return (
    <RequireAuth>
      <Applications />
    </RequireAuth>
  );
}
