"use client";

import { useState, useEffect } from "react";
import Avatar from "@/components/Avatar";
import { api } from "@/lib/api";

const MOCK_STATS = {
  overview: {
    totalUsers: 1420,
    totalAlumni: 890,
    totalStudents: 520,
    totalMentors: 114,
    totalJobs: 48,
    totalEvents: 12,
    employedAlumniCount: 785,
    employmentRate: 88,
    unverifiedAlumni: 4,
  },
  charts: {
    industryDistribution: [
      { name: "Teknoloji / Yazılım", count: 320, percentage: 36 },
      { name: "Finans & Bankacılık", count: 210, percentage: 24 },
      { name: "Hukuk & Danışmanlık", count: 145, percentage: 16 },
      { name: "Sağlık & Biyoteknoloji", count: 110, percentage: 12 },
      { name: "Eğitim & Akademi", count: 70, percentage: 8 },
      { name: "Diğer Sektörler", count: 35, percentage: 4 },
    ],
    topCompanies: [
      { company: "TechCorp", count: 42 },
      { company: "FinScale", count: 28 },
      { company: "Global Analytics", count: 24 },
      { company: "Demir Hukuk", count: 18 },
      { company: "Trendyol", count: 15 },
    ],
    graduationYearDistribution: [
      { year: 2020, count: 160 },
      { year: 2021, count: 180 },
      { year: 2022, count: 210 },
      { year: 2023, count: 240 },
      { year: 2024, count: 100 },
    ],
  },
};

const MOCK_PENDING_USERS = [
  {
    id: "p-1",
    email: "berkay.k@istanbul.edu.tr",
    role: "ALUMNI",
    isVerified: false,
    createdAt: "2026-11-14T09:20:00Z",
    profile: {
      firstName: "Berkay",
      lastName: "Korkmaz",
      headline: "Frontend Dev @ SoftSolutions",
    },
    academicHistories: [
      { department: "Bilgisayar Mühendisliği", graduationYear: 2022 },
    ],
  },
  {
    id: "p-2",
    email: "selin.t@istanbul.edu.tr",
    role: "ALUMNI",
    isVerified: false,
    createdAt: "2026-11-18T16:05:00Z",
    profile: {
      firstName: "Selin",
      lastName: "Tekin",
      headline: "Junior Financial Analyst @ Akbank",
    },
    academicHistories: [
      { department: "İktisat", graduationYear: 2023 },
    ],
  },
];

const ROLE_LABELS: Record<string, string> = {
  ALUMNI: "Mezun",
  STUDENT: "Öğrenci",
  ADMIN: "Yönetici",
  MENTOR: "Mentor",
};

const fmt = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n.toLocaleString("tr-TR") : "—");

function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(MOCK_STATS);
  const [pendingUsers, setPendingUsers] = useState<any[]>(MOCK_PENDING_USERS);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const statsRes = await api.get("/admin/statistics");
      if (statsRes.data?.data) {
        setStats(statsRes.data.data);
      }
      const pendingRes = await api.get("/admin/verifications");
      if (pendingRes.data?.data) {
        setPendingUsers(pendingRes.data.data);
      }
    } catch {
      // Geliştirmede mock veriler kalır
    }
  };

  const handleVerify = async (userId: string, approve: boolean) => {
    try {
      await api.patch(`/admin/verifications/${userId}`, { isVerified: approve });
    } catch {
      // Yerel fallback
    }

    setPendingUsers((prev) => prev.filter((u) => u.id !== userId));
    setActionMessage(approve ? "Kayıt onaylandı, mezun rozeti tanımlandı." : "Kayıt reddedildi.");
    setTimeout(() => setActionMessage(null), 3000);
  };

  const overview = stats?.overview ?? {};
  const industries: any[] = stats?.charts?.industryDistribution ?? [];
  const companies: any[] = stats?.charts?.topCompanies ?? [];
  const alumniBase = Number(overview.totalAlumni) || industries.reduce((s, i) => s + (Number(i.count) || 0), 0) || 1;

  return (
    <div className="space-y-gap">
      <header className="page-head !mb-0">
        <div>
          <h1 className="page-title">Yönetim paneli</h1>
          <p className="page-sub">Doğrulama bekleyen kayıtlar ve ağın genel durumu.</p>
        </div>
      </header>

      <section aria-labelledby="overview-title">
        <h2 id="overview-title" className="sr-only">
          Genel bakış
        </h2>
        <div className="kpi-strip">
          <div className="kpi">
            <p className="kpi-label">Toplam kullanıcı</p>
            <p className="kpi-value">{fmt(overview.totalUsers)}</p>
            <p className="kpi-note">
              {fmt(overview.totalAlumni)} mezun, {fmt(overview.totalStudents)} öğrenci
            </p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Doğrulama bekleyen</p>
            <p className="kpi-value">{fmt(pendingUsers.length)}</p>
            <p className="kpi-note">Diploma kontrolü gereken kayıt</p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Açık ilan</p>
            <p className="kpi-value">{fmt(overview.totalJobs)}</p>
            <p className="kpi-note">İş ve staj ilanı</p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Etkinlik</p>
            <p className="kpi-value">{fmt(overview.totalEvents)}</p>
            <p className="kpi-note">Toplam, {fmt(overview.totalMentors)} gönüllü mentor</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="pending-title">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="pending-title" className="section-title">
            Doğrulama bekleyenler
          </h2>
          <p className="text-[13px] text-muted tabular-nums">{pendingUsers.length} kayıt</p>
        </div>

        {actionMessage && (
          <div className="alert alert-success mb-3" role="status">
            {actionMessage}
          </div>
        )}

        <div className="card overflow-hidden">
          {pendingUsers.length === 0 ? (
            <p className="card-pad text-sm text-ink">Bekleyen doğrulama yok.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Kişi</th>
                    <th scope="col" className="max-md:hidden">
                      Rol
                    </th>
                    <th scope="col" className="max-lg:hidden">
                      Bölüm
                    </th>
                    <th scope="col" className="max-md:hidden">
                      Kayıt tarihi
                    </th>
                    <th scope="col" className="text-right">
                      <span className="sr-only">İşlemler</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pendingUsers.map((user) => {
                    const name =
                      [user.profile?.firstName, user.profile?.lastName].filter(Boolean).join(" ") || user.email;
                    const academic = user.academicHistories?.[0];
                    const department = academic?.department
                      ? `${academic.department}${academic.graduationYear ? ` (${academic.graduationYear})` : ""}`
                      : "—";
                    const role = ROLE_LABELS[user.role] || user.role || "—";
                    return (
                      <tr key={user.id}>
                        <td className="py-2.5">
                          <div className="flex items-center gap-3">
                            <Avatar name={name} src={user.avatarUrl} />
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-ink">{name}</div>
                              <div className="truncate text-[13px] text-muted">{user.email}</div>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-muted md:hidden">
                                <span className="pill-neutral">{role}</span>
                                <span>{department}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="max-md:hidden">
                          <span className="pill-neutral">{role}</span>
                        </td>
                        <td className="text-muted max-lg:hidden">{department}</td>
                        <td className="whitespace-nowrap text-muted tabular-nums max-md:hidden">
                          {formatDate(user.createdAt)}
                        </td>
                        <td className="text-right">
                          <div className="inline-flex flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleVerify(user.id, true)}
                              className="btn-secondary btn-sm"
                              aria-label={`${name} kaydını onayla`}
                            >
                              Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerify(user.id, false)}
                              className="btn-danger btn-sm"
                              aria-label={`${name} kaydını reddet`}
                            >
                              Reddet
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-gap lg:grid-cols-2">
        <section aria-labelledby="industry-title">
          <h2 id="industry-title" className="section-title mb-3">
            Sektör dağılımı
          </h2>
          <div className="card overflow-hidden">
            {industries.length === 0 ? (
              <p className="card-pad text-sm text-muted">Henüz sektör verisi yok.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Sektör</th>
                    <th scope="col" className="num">
                      Mezun
                    </th>
                    <th scope="col" className="w-[38%]">
                      Pay
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {industries.map((item) => {
                    const pct =
                      Number(item.percentage) || Math.round(((Number(item.count) || 0) / alumniBase) * 100);
                    return (
                      <tr key={item.name}>
                        <td>{item.name}</td>
                        <td className="num">{fmt(item.count)}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="h-1 flex-1 overflow-hidden rounded-full bg-accent-track">
                              <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, pct)}%` }} />
                            </div>
                            <span className="w-9 text-right text-[13px] tabular-nums text-muted">%{pct}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section aria-labelledby="companies-title">
          <h2 id="companies-title" className="section-title mb-3">
            En çok mezun çalıştıran şirketler
          </h2>
          <div className="card overflow-hidden">
            {companies.length === 0 ? (
              <p className="card-pad text-sm text-muted">Henüz şirket verisi yok.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Şirket</th>
                    <th scope="col" className="num">
                      Çalışan mezun
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {companies.map((c) => (
                    <tr key={c.company}>
                      <td className="font-medium">{c.company}</td>
                      <td className="num">{fmt(c.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <p className="mt-2 text-[13px] text-muted">
            İstihdam oranı: <span className="tabular-nums text-ink">%{fmt(overview.employmentRate)}</span>
          </p>
        </section>
      </div>
    </div>
  );
}
