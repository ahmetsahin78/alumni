"use client";

import { useState, useEffect } from "react";
import { ExternalLink, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

const MOCK_JOBS = [
  {
    id: "job-1",
    title: "Junior Backend Developer",
    company: "TechCorp",
    location: "İstanbul (Hibrit)",
    type: "FULL_TIME",
    industry: "Teknoloji",
    description: "Ekibimize katılacak hevesli Junior Backend Geliştirici arıyoruz. Node.js ve SQL deneyimi olan mezunlar önceliklidir.",
    requirements: "Node.js/TypeScript temeli, REST API kavramları, Git bilgisi.",
    salaryRange: "₺45.000 - ₺60.000",
    author: {
      profile: { firstName: "Ahmet", lastName: "Yılmaz" },
    },
    _count: { applications: 14 },
    createdAt: "2026-09-20T10:00:00Z",
  },
  {
    id: "job-2",
    title: "Yaz Stajyeri - Veri Analitiği",
    company: "Global Analytics",
    location: "İstanbul (Uzaktan)",
    type: "INTERNSHIP",
    industry: "Teknoloji",
    description: "Büyük veri projelerinde görev alacak, Python ve SQL bilen 3. ve 4. sınıf öğrencileri için staj imkanı.",
    requirements: "Python (Pandas, Numpy), Temel SQL bilgisi, problem çözme becerisi.",
    salaryRange: "Ücretli Staj",
    author: {
      profile: { firstName: "Elif", lastName: "Aydın" },
    },
    _count: { applications: 31 },
    createdAt: "2026-09-22T14:30:00Z",
  },
  {
    id: "job-3",
    title: "Product Operations Specialist",
    company: "FinScale",
    location: "Londra / Hibrit",
    type: "FULL_TIME",
    industry: "Finans",
    description: "FinTech ürün süreçlerinin operasyonel yönetiminde çalışacak, dinamik takım arkadaşı arıyoruz.",
    requirements: "İktisat veya Mühendislik mezunu, akıcı İngilizce, analitik düşünme.",
    salaryRange: "£38,000 - £48,000 / yıl",
    author: {
      profile: { firstName: "Zeynep", lastName: "Kaya" },
    },
    _count: { applications: 6 },
    createdAt: "2026-09-24T09:15:00Z",
  },
];

const TYPE_TABS = [
  { value: "", label: "Tümü" },
  { value: "FULL_TIME", label: "Tam zamanlı" },
  { value: "INTERNSHIP", label: "Staj" },
  { value: "REMOTE", label: "Uzaktan" },
];

const TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "Tam zamanlı",
  PART_TIME: "Yarı zamanlı",
  INTERNSHIP: "Staj",
  REMOTE: "Uzaktan",
  CONTRACT: "Sözleşmeli",
};

const EMPTY_JOB = {
  title: "",
  company: "",
  location: "İstanbul",
  type: "FULL_TIME",
  industry: "Teknoloji",
  description: "",
  requirements: "",
  applicationUrl: "",
  salaryRange: "",
};

type FieldErrors = Partial<Record<keyof typeof EMPTY_JOB, string>>;

/** API'nin İngilizce kural mesajlarını arayüz diline çevirir (ddd.md JobPosting kuralları). */
function toTurkish(message: string): string {
  if (/at most 120/i.test(message)) return "Başlık en fazla 120 karakter olabilir.";
  if (/required/i.test(message)) return "Bu alan zorunlu.";
  if (/must be a string/i.test(message)) return "Geçerli bir metin gir.";
  return message;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

export default function JobsPage() {
  const { user, hasRole } = useAuth();
  const canPost = hasRole("ALUMNI", "FACULTY", "ADMIN");
  const [applyState, setApplyState] = useState<Record<string, "busy" | "done" | string>>({});
  const [jobs, setJobs] = useState<any[]>(MOCK_JOBS);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newJob, setNewJob] = useState(EMPTY_JOB);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchJobs = async () => {
    try {
      const res = await api.get(`/jobs?search=${searchTerm}&type=${selectedType}`);
      if (res.data?.data && res.data.data.length > 0) {
        setJobs(res.data.data);
      }
    } catch {
      // Fallback: mock ilanlar kalır
    }
  };

  useEffect(() => {
    fetchJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, selectedType]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isModalOpen]);

  const openModal = () => {
    setFieldErrors({});
    setFormError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setFieldErrors({});
    setFormError(null);
  };

  const addLocally = () => {
    setJobs((prev) => [
      { id: `job-${Date.now()}`, ...newJob, _count: { applications: 0 }, createdAt: new Date().toISOString() },
      ...prev,
    ]);
  };

  const finishCreate = () => {
    setIsModalOpen(false);
    setNewJob(EMPTY_JOB);
    setFieldErrors({});
    setFormError(null);
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);
    try {
      const res = await api.post("/jobs", newJob);
      if (res.data?.data) {
        setJobs((prev) => [res.data.data, ...prev]);
      } else {
        addLocally();
      }
      finishCreate();
    } catch (err: any) {
      const fields = err?.response?.status === 400 ? err.response.data?.fields : null;
      if (fields && typeof fields === "object") {
        const mapped: FieldErrors = {};
        for (const [key, msg] of Object.entries(fields)) {
          mapped[key as keyof FieldErrors] = toTurkish(String(msg));
        }
        setFieldErrors(mapped);
        setFormError("İlan yayınlanmadı. İşaretli alanları düzeltip tekrar dene.");
      } else if (err?.response) {
        // 401 / 403 / 409: sunucunun mesajını göster
        setFormError(err.response.data?.message || err.response.data?.error || "İlan yayınlanamadı.");
      } else {
        // Sunucuya ulaşılamadı: demo için ilanı yerelde ekle
        addLocally();
        finishCreate();
      }
    } finally {
      setSubmitting(false);
    }
  };

  /** Giriş yapan kullanıcı adına başvuru: POST /api/jobs/:id/applications (token ile) */
  const apply = async (jobId: string | number) => {
    const key = String(jobId);
    setApplyState((s) => ({ ...s, [key]: "busy" }));
    try {
      await api.post(`/jobs/${jobId}/applications`, {});
      setApplyState((s) => ({ ...s, [key]: "done" }));
    } catch (err: any) {
      const status = err?.response?.status;
      const msg =
        status === 409 ? "done" : status === 404 ? "İlan bulunamadı" : err?.response?.data?.message || "Başvurulamadı";
      setApplyState((s) => ({ ...s, [key]: msg }));
    }
  };

  const filteredJobs = jobs.filter((j) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      (j.title || "").toLowerCase().includes(q) ||
      (j.company || "").toLowerCase().includes(q) ||
      (j.description || "").toLowerCase().includes(q);
    const matchesType = !selectedType || j.type === selectedType;
    return matchesSearch && matchesType;
  });

  const errorId = (name: keyof FieldErrors) => (fieldErrors[name] ? `job-${name}-error` : undefined);

  return (
    <div>
      <header className="page-head">
        <div>
          <h1 className="page-title">İş ilanları</h1>
          <p className="page-sub">Mezunlarımızın paylaştığı iş ve staj ilanları. Sana uyanı bul, doğrudan başvur.</p>
        </div>
        {canPost ? (
          <button type="button" onClick={openModal} className="btn-primary">
            <Plus size={16} strokeWidth={1.6} aria-hidden="true" /> İlan yayınla
          </button>
        ) : !user ? (
          <Link href="/login?next=/jobs" className="btn-secondary">
            Başvurmak için giriş yap
          </Link>
        ) : null}
      </header>

      <section aria-labelledby="jobs-list-title">
        <h2 id="jobs-list-title" className="sr-only">
          İlan listesi
        </h2>

        <div className="tabs" role="tablist" aria-label="İlan türü">
          {TYPE_TABS.map((t) => {
            const active = selectedType === t.value;
            return (
              <button
                key={t.value || "all"}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedType(t.value)}
                className={`tab ${active ? "tab-active" : ""}`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="my-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search
              size={16}
              strokeWidth={1.6}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <label htmlFor="job-search" className="sr-only">
              İlanlarda ara
            </label>
            <input
              id="job-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pozisyon, şirket veya anahtar kelime"
              className="input pl-9"
            />
          </div>
          <p className="text-sm text-muted tabular-nums" aria-live="polite">
            {filteredJobs.length} ilan
          </p>
        </div>

        <div className="card overflow-hidden">
          {filteredJobs.length === 0 ? (
            <div className="card-pad flex flex-col items-start gap-3">
              <p className="text-sm text-ink">
                {jobs.length === 0 ? "Henüz ilan yok. İlk ilanı sen yayınla." : "Bu aramaya uyan ilan yok."}
              </p>
              {jobs.length === 0 ? (
                <button type="button" onClick={openModal} className="btn-secondary btn-sm">
                  İlan yayınla
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedType("");
                  }}
                  className="btn-secondary btn-sm"
                >
                  Filtreleri temizle
                </button>
              )}
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">İlan</th>
                  <th scope="col" className="max-md:hidden">
                    Tür
                  </th>
                  <th scope="col" className="max-lg:hidden">
                    Sektör
                  </th>
                  <th scope="col" className="max-md:hidden">
                    Tarih
                  </th>
                  <th scope="col" className="num max-sm:hidden">
                    Başvuru
                  </th>
                  <th scope="col" className="text-right">
                    <span className="sr-only">İşlem</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map((job) => {
                  const typeLabel = TYPE_LABELS[job.type] || job.type || "—";
                  const applicants = job._count?.applications;
                  return (
                    <tr key={job.id}>
                      <td className="py-3">
                        <div className="font-semibold text-ink">{job.title}</div>
                        <div className="mt-0.5 text-[13px] text-muted">
                          {job.company}
                          {job.location ? ` · ${job.location}` : ""}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-muted md:hidden">
                          <span className="pill-accent">{typeLabel}</span>
                          <span>{formatDate(job.createdAt)}</span>
                          {typeof applicants === "number" && (
                            <span className="tabular-nums sm:hidden">{applicants} başvuru</span>
                          )}
                        </div>
                      </td>
                      <td className="max-md:hidden">
                        <span className="pill-accent">{typeLabel}</span>
                      </td>
                      <td className="text-muted max-lg:hidden">{job.industry || "—"}</td>
                      <td className="whitespace-nowrap text-muted tabular-nums max-md:hidden">
                        {formatDate(job.createdAt)}
                      </td>
                      <td className="num max-sm:hidden">{typeof applicants === "number" ? applicants : "—"}</td>
                      <td className="text-right">
                        {job.applicationUrl ? (
                          <a
                            href={job.applicationUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-secondary btn-sm"
                            aria-label={`${job.title} ilanına başvur (yeni sekmede açılır)`}
                          >
                            Başvur <ExternalLink size={16} strokeWidth={1.6} aria-hidden="true" />
                          </a>
                        ) : !user ? (
                          <Link href="/login?next=/jobs" className="btn-secondary btn-sm">
                            Başvur
                          </Link>
                        ) : applyState[String(job.id)] === "done" ? (
                          <span className="pill-positive">Başvurdun</span>
                        ) : applyState[String(job.id)] && applyState[String(job.id)] !== "busy" ? (
                          <span className="text-[13px] text-negative">{applyState[String(job.id)]}</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            disabled={applyState[String(job.id)] === "busy"}
                            onClick={() => apply(job.id)}
                            aria-label={`${job.title} ilanına başvur`}
                          >
                            {applyState[String(job.id)] === "busy" ? "Gönderiliyor…" : "Başvur"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-form-title"
            className="card card-pad max-h-[90vh] w-full max-w-xl overflow-y-auto"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="job-form-title" className="section-title">
                  Yeni ilan yayınla
                </h2>
                <p className="mt-1 text-[13px] text-muted">Başlık ve şirket zorunlu, diğer alanlar isteğe bağlı.</p>
              </div>
              <button type="button" onClick={closeModal} className="btn-ghost btn-sm" aria-label="Kapat">
                <X size={16} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="alert alert-error mb-4" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label htmlFor="job-title" className="label">
                  Pozisyon başlığı
                </label>
                <input
                  id="job-title"
                  type="text"
                  required
                  maxLength={120}
                  aria-describedby={["job-title-hint", errorId("title")].filter(Boolean).join(" ")}
                  aria-invalid={!!fieldErrors.title}
                  value={newJob.title}
                  onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                  placeholder="Örn. Frontend Developer"
                  className="input"
                />
                <p id="job-title-hint" className="hint">
                  En fazla 120 karakter
                </p>
                {fieldErrors.title && (
                  <p id="job-title-error" className="field-error">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="job-company" className="label">
                    Şirket
                  </label>
                  <input
                    id="job-company"
                    type="text"
                    required
                    aria-describedby={errorId("company")}
                    aria-invalid={!!fieldErrors.company}
                    value={newJob.company}
                    onChange={(e) => setNewJob({ ...newJob, company: e.target.value })}
                    placeholder="Örn. Trendyol"
                    className="input"
                  />
                  {fieldErrors.company && (
                    <p id="job-company-error" className="field-error">
                      {fieldErrors.company}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="job-location" className="label">
                    Şehir (isteğe bağlı)
                  </label>
                  <input
                    id="job-location"
                    type="text"
                    aria-describedby={errorId("location")}
                    aria-invalid={!!fieldErrors.location}
                    value={newJob.location}
                    onChange={(e) => setNewJob({ ...newJob, location: e.target.value })}
                    placeholder="İstanbul (Hibrit)"
                    className="input"
                  />
                  {fieldErrors.location && (
                    <p id="job-location-error" className="field-error">
                      {fieldErrors.location}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="job-type" className="label">
                    Çalışma şekli
                  </label>
                  <select
                    id="job-type"
                    value={newJob.type}
                    onChange={(e) => setNewJob({ ...newJob, type: e.target.value })}
                    className="input"
                  >
                    <option value="FULL_TIME">Tam zamanlı</option>
                    <option value="INTERNSHIP">Staj</option>
                    <option value="REMOTE">Uzaktan</option>
                    <option value="PART_TIME">Yarı zamanlı</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="job-industry" className="label">
                    Sektör
                  </label>
                  <input
                    id="job-industry"
                    type="text"
                    value={newJob.industry}
                    onChange={(e) => setNewJob({ ...newJob, industry: e.target.value })}
                    placeholder="Teknoloji"
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="job-salary" className="label">
                    Ücret
                  </label>
                  <input
                    id="job-salary"
                    type="text"
                    value={newJob.salaryRange}
                    onChange={(e) => setNewJob({ ...newJob, salaryRange: e.target.value })}
                    placeholder="İsteğe bağlı"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="job-description" className="label">
                  Açıklama (isteğe bağlı)
                </label>
                <textarea
                  id="job-description"
                  rows={3}
                  aria-describedby={errorId("description")}
                  aria-invalid={!!fieldErrors.description}
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  placeholder="İşin detayları, sorumluluklar"
                  className="input"
                />
                {fieldErrors.description && (
                  <p id="job-description-error" className="field-error">
                    {fieldErrors.description}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="job-requirements" className="label">
                  Aranan nitelikler
                </label>
                <input
                  id="job-requirements"
                  type="text"
                  value={newJob.requirements}
                  onChange={(e) => setNewJob({ ...newJob, requirements: e.target.value })}
                  placeholder="Örn. React, Tailwind, Git"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="job-url" className="label">
                  Başvuru bağlantısı
                </label>
                <input
                  id="job-url"
                  type="url"
                  value={newJob.applicationUrl}
                  onChange={(e) => setNewJob({ ...newJob, applicationUrl: e.target.value })}
                  placeholder="https://"
                  className="input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={closeModal} className="btn-ghost">
                  Vazgeç
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Yayınlanıyor…" : "İlanı yayınla"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
