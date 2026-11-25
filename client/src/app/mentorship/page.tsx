"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { api, MOCK_ALUMNI } from "@/lib/api";
import Avatar from "@/components/Avatar";
import RequireAuth from "@/components/RequireAuth";

const MOCK_REQUESTS = [
  {
    id: "req-1",
    mentor: {
      profile: { firstName: "Ahmet", lastName: "Yılmaz", headline: "Senior Software Engineer @ TechCorp" },
    },
    mentee: {
      profile: { firstName: "Can", lastName: "Öztürk", headline: "3. Sınıf Öğrencisi" },
    },
    message: "Backend kariyer adımları ve açık kaynak projelere katkı sağlamak hakkında fikirlerinizi rica ediyorum.",
    status: "ACCEPTED",
    meetingUrl: "https://meet.google.com/abc-defg-hij",
    createdAt: "2026-09-25T11:00:00Z",
  },
  {
    id: "req-2",
    mentor: {
      profile: { firstName: "Zeynep", lastName: "Kaya", headline: "Product Manager @ FinScale" },
    },
    mentee: {
      profile: { firstName: "Can", lastName: "Öztürk", headline: "3. Sınıf Öğrencisi" },
    },
    message: "Yazılım geçmişiyle ürün yönetimine nasıl geçiş yapabilirim? Tavsiyeleriniz benim için çok kıymetli.",
    status: "PENDING",
    createdAt: "2026-09-26T15:20:00Z",
  },
];

function StatusPill({ status }: { status: string }) {
  if (status === "ACCEPTED") return <span className="pill-positive">Kabul edildi</span>;
  if (status === "REJECTED") return <span className="pill-negative">Reddedildi</span>;
  return <span className="pill-warning">Bekliyor</span>;
}

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

function MentorshipPage() {
  const [activeTab, setActiveTab] = useState<"mentors" | "my_requests">("mentors");
  const mentors = MOCK_ALUMNI.filter((a) => a.profile.isMentor);
  const [requests, setRequests] = useState<any[]>(MOCK_REQUESTS);

  useEffect(() => {
    fetchMyRequests();
  }, []);

  const fetchMyRequests = async () => {
    try {
      const res = await api.get("/mentorship/requests");
      if (res.data?.data && res.data.data.length > 0) {
        setRequests(res.data.data);
      }
    } catch {
      // Örnek veriyle devam
    }
  };

  const tabs = [
    { key: "mentors" as const, label: `Mentorlar (${mentors.length})` },
    { key: "my_requests" as const, label: `Taleplerim (${requests.length})` },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Mentorluk</h1>
          <p className="page-sub">
            Senden önce bu yoldan geçen mezunlardan birine yaz, birebir görüşme iste.
          </p>
        </div>
      </div>

      {/* Telefonda iki liste arasında geçiş; geniş ekranda ikisi yan yana */}
      <div className="tabs mb-gap lg:hidden" role="tablist" aria-label="Mentorluk bölümleri">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            onClick={() => setActiveTab(t.key)}
            className={`tab ${activeTab === t.key ? "tab-active" : ""}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-gap lg:grid-cols-[1fr_340px]">
        {/* Mentor listesi */}
        <section
          aria-labelledby="mentors-title"
          className={activeTab === "mentors" ? "" : "max-lg:hidden"}
        >
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="mentors-title" className="section-title">
              Mentorlar
            </h2>
            <span className="text-sm text-muted tabular-nums">{mentors.length} mentor</span>
          </div>

          <div className="card">
            {mentors.length === 0 ? (
              <div className="card-pad flex flex-col items-start gap-3">
                <p className="text-sm text-muted">Şu an mentorluk veren mezun yok.</p>
                <Link href="/alumni" className="btn-secondary">
                  Mezun dizinine git
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-rule">
                {mentors.map((m) => {
                  const name = `${m.profile.firstName ?? ""} ${m.profile.lastName ?? ""}`.trim();
                  const job =
                    m.workExperiences?.find((w: any) => w.isCurrent) ?? m.workExperiences?.[0];
                  const roleLine = job ? `${job.position} · ${job.company}` : m.profile.headline;
                  const dept = m.academicHistories?.[0]?.department;
                  const topics = m.profile.mentorshipTopics
                    ? String(m.profile.mentorshipTopics)
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean)
                    : [];
                  return (
                    <li
                      key={m.id}
                      className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-4 sm:px-5"
                    >
                      <div className="flex min-w-0 flex-1 gap-3">
                        <Avatar name={name} size={40} src={(m as any).avatarUrl} />
                        <div className="min-w-0">
                          <Link
                            href={`/alumni/${m.id}`}
                            className="font-semibold text-ink hover:underline"
                          >
                            {name}
                          </Link>
                          <p className="text-[13px] text-muted">
                            {roleLine}
                            {dept && ` · ${dept}`}
                          </p>
                          {topics.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Uzmanlık alanları">
                              {topics.map((t) => (
                                <li key={t} className="pill-neutral">
                                  {t}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                      <Link
                        href={`/alumni/${m.id}`}
                        className="btn-secondary self-start max-sm:ml-[52px]"
                      >
                        Talep gönder
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Sağ sütun: taleplerim */}
        <aside
          aria-labelledby="requests-title"
          className={activeTab === "my_requests" ? "" : "max-lg:hidden"}
        >
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="requests-title" className="section-title">
              Taleplerim
            </h2>
            <span className="text-sm text-muted tabular-nums">{requests.length} talep</span>
          </div>

          <div className="card">
            {requests.length === 0 ? (
              <div className="card-pad">
                <p className="text-sm text-muted">
                  Henüz talep göndermedin. Mentorlar listesinden birini seç.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-rule">
                {requests.map((req) => {
                  const mp = req.mentor?.profile ?? {};
                  const name = `${mp.firstName ?? ""} ${mp.lastName ?? ""}`.trim();
                  return (
                    <li key={req.id} className="px-4 py-4">
                      <div className="flex items-start gap-3">
                        <Avatar name={name} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="truncate font-semibold text-ink">{name}</span>
                            <StatusPill status={req.status} />
                          </div>
                          {mp.headline && (
                            <p className="truncate text-[13px] text-muted">{mp.headline}</p>
                          )}
                          <p className="mt-2 line-clamp-2 text-[13px] text-ink">{req.message}</p>
                          <p className="mt-1 text-[12px] text-muted tabular-nums">
                            {formatDate(req.createdAt)}
                          </p>
                          {req.meetingUrl && (
                            <a
                              href={req.meetingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-secondary btn-sm mt-3"
                            >
                              Görüşmeye katıl
                              <ExternalLink size={16} strokeWidth={1.6} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <RequireAuth>
      <MentorshipPage />
    </RequireAuth>
  );
}
