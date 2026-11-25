"use client";

/**
 * İlanlarım (/me/jobs) — yalnızca ALUMNI, FACULTY ve ADMIN.
 *   GET  /api/users/:id/jobs   -> kendi ilanlarım (başvuru sayısıyla)
 *   POST /api/users/:id/jobs   -> authenticate -> selfOrAdmin -> validateJobPosting -> 201
 */
import { useEffect, useState } from "react";
import RequireAuth from "@/components/RequireAuth";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const TYPES = [
  ["FULL_TIME", "Tam zamanlı"],
  ["PART_TIME", "Yarı zamanlı"],
  ["INTERNSHIP", "Staj"],
  ["REMOTE", "Uzaktan"],
  ["CONTRACT", "Sözleşmeli"],
] as const;
const TYPE_LABEL: Record<string, string> = Object.fromEntries(TYPES);

interface JobRow {
  id: number;
  title: string;
  company: string;
  location: string | null;
  type: string;
  createdAt: string;
  _count?: { applications: number };
}

const EMPTY = { title: "", company: "", location: "", description: "", type: "FULL_TIME" };

function MyJobs() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobRow[] | null>(null);
  const [form, setForm] = useState({ ...EMPTY, company: user?.company ?? "" });
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = () =>
    api
      .get(`/users/${user!.id}/jobs`)
      .then((res) => setJobs(res.data))
      .catch(() => setMessage({ type: "error", text: "İlanlar yüklenemedi. Sunucu çalışıyor mu?" }));

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      await api.post(`/users/${user!.id}/jobs`, form);
      setForm({ ...EMPTY, company: form.company });
      setOpen(false);
      setMessage({ type: "success", text: "İlanın yayında." });
      await load();
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.fields) setFieldErrors(data.fields);
      setMessage({ type: "error", text: data?.fields ? "İlan bilgilerini kontrol et." : data?.message || data?.error || "Yayınlanamadı." });
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const totalApplications = (jobs ?? []).reduce((n, j) => n + (j._count?.applications ?? 0), 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">İlanlarım</h1>
          <p className="page-sub tabular-nums">
            {jobs ? `${jobs.length} ilan · ${totalApplications} başvuru` : "Yayınladığın ilanlar ve gelen başvurular."}
          </p>
        </div>
        {!open && (
          <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
            Yeni ilan yayınla
          </button>
        )}
      </div>

      {message && (
        <div role={message.type === "error" ? "alert" : "status"} className={`alert alert-${message.type} mb-gap`}>
          {message.text}
        </div>
      )}

      {open && (
        <section className="card card-pad mb-gap max-w-[720px]" aria-labelledby="new-job">
          <h2 id="new-job" className="section-title">
            Yeni ilan
          </h2>
          <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2">
              <label htmlFor="title" className="label">
                Başlık
              </label>
              <input
                id="title"
                className="input"
                maxLength={120}
                required
                value={form.title}
                onChange={set("title")}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={`title-hint${fieldErrors.title ? " title-error" : ""}`}
              />
              <p id="title-hint" className="hint tabular-nums">
                Zorunlu, en fazla 120 karakter ({form.title.length}/120).
              </p>
              {fieldErrors.title && (
                <p id="title-error" className="field-error">
                  {fieldErrors.title}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="company" className="label">
                Şirket
              </label>
              <input
                id="company"
                className="input"
                required
                value={form.company}
                onChange={set("company")}
                aria-invalid={Boolean(fieldErrors.company)}
                aria-describedby={fieldErrors.company ? "company-error" : undefined}
              />
              {fieldErrors.company && (
                <p id="company-error" className="field-error">
                  {fieldErrors.company}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="location" className="label">
                Şehir <span className="font-normal text-muted">(isteğe bağlı)</span>
              </label>
              <input id="location" className="input" value={form.location} onChange={set("location")} />
            </div>
            <div>
              <label htmlFor="type" className="label">
                Tür
              </label>
              <select id="type" className="input" value={form.type} onChange={set("type")}>
                {TYPES.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="description" className="label">
                Açıklama <span className="font-normal text-muted">(isteğe bağlı)</span>
              </label>
              <textarea id="description" rows={4} className="input" value={form.description} onChange={set("description")} />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Yayınlanıyor…" : "İlanı yayınla"}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
                Vazgeç
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card overflow-hidden" aria-label="İlan listesi">
        {jobs === null ? (
          <p className="card-pad text-sm text-muted">Yükleniyor…</p>
        ) : jobs.length === 0 ? (
          <div className="card-pad">
            <p className="font-medium text-ink">Henüz ilan yayınlamadın.</p>
            <p className="mt-1 text-sm text-muted">Ekibine İÜ&apos;lü birini al: ilk ilanını yayınla.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>İlan</th>
                  <th>Tür</th>
                  <th className="num">Başvuru</th>
                  <th className="num">Yayın tarihi</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="h-16">
                      <span className="font-semibold text-ink">{j.title}</span>
                      <span className="block text-[13px] text-muted">
                        {j.company} · {j.location || "Konum belirtilmedi"}
                      </span>
                    </td>
                    <td>
                      <span className="pill-accent">{TYPE_LABEL[j.type] ?? j.type}</span>
                    </td>
                    <td className="num">{j._count?.applications ?? 0}</td>
                    <td className="num text-muted">
                      {new Date(j.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })}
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
    <RequireAuth roles={["ALUMNI", "FACULTY", "ADMIN"]}>
      <MyJobs />
    </RequireAuth>
  );
}
