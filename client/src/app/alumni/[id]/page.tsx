"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Linkedin, Github, Globe, Mail } from "lucide-react";
import { api, MOCK_ALUMNI } from "@/lib/api";
import Avatar from "@/components/Avatar";

type TabKey = "overview" | "experience" | "education";

const ICON = { size: 16, strokeWidth: 1.6, "aria-hidden": true } as const;

function formatMonth(value?: string) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("tr-TR", { month: "short", year: "numeric" });
}

export default function AlumniDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const [alumni, setAlumni] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  // Mentorluk talebi penceresi
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mentorMessage, setMentorMessage] = useState("");
  const [requestSent, setRequestSent] = useState(false);

  useEffect(() => {
    fetchAlumniDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isModalOpen]);

  const fetchAlumniDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/alumni/${id}`);
      if (res.data?.data) {
        setAlumni(res.data.data);
      } else {
        const found = MOCK_ALUMNI.find((a) => a.id === id) || MOCK_ALUMNI[0];
        setAlumni(found);
      }
    } catch {
      const found = MOCK_ALUMNI.find((a) => a.id === id) || MOCK_ALUMNI[0];
      setAlumni(found);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMentorshipRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/mentorship/requests", {
        mentorId: alumni.id,
        message: mentorMessage,
      });
      setRequestSent(true);
      setTimeout(() => {
        setIsModalOpen(false);
        setRequestSent(false);
        setMentorMessage("");
      }, 2000);
    } catch {
      // Demo için başarılı say
      setRequestSent(true);
      setTimeout(() => {
        setIsModalOpen(false);
        setRequestSent(false);
        setMentorMessage("");
      }, 2000);
    }
  };

  const backLink = (
    <Link
      href="/alumni"
      className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-ink"
    >
      <ArrowLeft {...ICON} /> Mezun dizini
    </Link>
  );

  if (loading || !alumni) {
    return (
      <>
        {backLink}
        <div className="card card-pad">
          <h1 className="sr-only">Mezun profili</h1>
          <p className="text-sm text-muted">Yükleniyor…</p>
        </div>
      </>
    );
  }

  const p = alumni.profile ?? {};
  const fullName = `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim();
  const works: any[] = alumni.workExperiences ?? [];
  const edus: any[] = alumni.academicHistories ?? [];
  const skills: any[] = alumni.skills ?? [];
  const currentJob = works.find((w) => w.isCurrent) ?? works[0];
  const latestEdu = edus[0];
  const city = p.location ? String(p.location).split(",")[0] : null;
  const roleLine = currentJob ? `${currentJob.position} · ${currentJob.company}` : p.headline;
  const meta = [latestEdu?.department, latestEdu?.graduationYear, city].filter(Boolean);

  const contacts = [
    alumni.email && { href: `mailto:${alumni.email}`, label: alumni.email, icon: Mail, external: false },
    p.linkedinUrl && { href: p.linkedinUrl, label: "LinkedIn profili", icon: Linkedin, external: true },
    p.githubUrl && { href: p.githubUrl, label: "GitHub profili", icon: Github, external: true },
    p.websiteUrl && { href: p.websiteUrl, label: "Kişisel web sitesi", icon: Globe, external: true },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Mail; external: boolean }[];

  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Genel bakış" },
    { key: "experience", label: `Deneyim (${works.length})` },
    { key: "education", label: `Eğitim (${edus.length})` },
  ];

  const experienceCard = (span: string) => (
    <section aria-labelledby="exp-title" className={`card card-pad ${span}`}>
      <h2 id="exp-title" className="section-title">
        Deneyim
      </h2>
      {works.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Henüz deneyim eklenmemiş.</p>
      ) : (
        <ul className="mt-2 divide-y divide-rule">
          {works.map((work) => (
            <li key={work.id} className="py-4 last:pb-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="text-[15px] font-semibold text-ink">{work.position}</h3>
                <span className="text-sm text-muted">· {work.company}</span>
                {work.isCurrent && <span className="pill-neutral">Şu an</span>}
              </div>
              <p className="mt-0.5 text-[13px] text-muted tabular-nums">
                {formatMonth(work.startDate)} – {work.isCurrent ? "Günümüz" : formatMonth(work.endDate) || "—"}
                {work.location && ` · ${work.location}`}
                {work.industry && ` · ${work.industry}`}
              </p>
              {work.description && <p className="mt-2 text-sm text-ink">{work.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const educationCard = (span: string) => (
    <section aria-labelledby="edu-title" className={`card card-pad ${span}`}>
      <h2 id="edu-title" className="section-title">
        Eğitim
      </h2>
      {edus.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Henüz eğitim bilgisi eklenmemiş.</p>
      ) : (
        <ul className="mt-2 divide-y divide-rule">
          {edus.map((edu) => (
            <li key={edu.id} className="py-4 last:pb-0">
              <h3 className="text-[15px] font-semibold text-ink">{edu.university}</h3>
              <p className="mt-0.5 text-sm text-ink">
                {edu.department}
                {edu.degree && ` · ${edu.degree}`}
              </p>
              <p className="mt-0.5 text-[13px] text-muted tabular-nums">
                {edu.faculty && `${edu.faculty} · `}
                {edu.startYear ?? "—"} – {edu.graduationYear ?? "—"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <>
      {backLink}

      {/* Nesne başlık kartı */}
      <section className="card card-pad flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={fullName} size={64} src={alumni.avatarUrl} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] font-semibold leading-tight text-ink">{fullName}</h1>
              {alumni.isVerified && <span className="pill-positive">Doğrulanmış</span>}
              {p.isMentor && <span className="pill-accent">Mentor</span>}
            </div>
            {roleLine && <p className="mt-1 text-[15px] text-ink">{roleLine}</p>}
            {meta.length > 0 && (
              <p className="mt-0.5 text-[13px] text-muted tabular-nums">{meta.join(" · ")}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 md:shrink-0">
          {p.isMentor && (
            <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary">
              Mentorluk iste
            </button>
          )}
          {p.linkedinUrl && (
            <a href={p.linkedinUrl} target="_blank" rel="noreferrer" className="btn-secondary">
              <Linkedin {...ICON} /> LinkedIn
            </a>
          )}
        </div>
      </section>

      {/* Sekmeler */}
      <div className="tabs mt-gap" role="tablist" aria-label="Profil bölümleri">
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

      <div className="mt-gap grid grid-cols-1 gap-gap lg:grid-cols-6">
        {activeTab === "overview" && (
          <>
            <section aria-labelledby="about-title" className="card card-pad lg:col-span-4">
              <h2 id="about-title" className="section-title">
                Hakkında
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink">
                {p.bio || "Henüz kendini tanıtan bir yazı eklememiş."}
              </p>
            </section>

            <section aria-labelledby="skills-title" className="card card-pad lg:col-span-2">
              <h2 id="skills-title" className="section-title">
                Yetenekler
              </h2>
              {skills.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Henüz yetenek eklenmemiş.</p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {skills.map((s: any, idx: number) => (
                    <li key={idx} className="pill-neutral">
                      {s.skill?.name || s.name}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {experienceCard("lg:col-span-4")}

            <section aria-labelledby="mentor-title" className="card card-pad lg:col-span-2">
              <h2 id="mentor-title" className="section-title">
                Mentorluk
              </h2>
              {p.isMentor ? (
                <>
                  <p className="mt-3 text-sm text-muted">Şu konularda yol gösteriyor:</p>
                  {p.mentorshipTopics ? (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {String(p.mentorshipTopics)
                        .split(",")
                        .map((t: string) => t.trim())
                        .filter(Boolean)
                        .map((t: string) => (
                          <li key={t} className="pill-accent">
                            {t}
                          </li>
                        ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-ink">—</p>
                  )}
                </>
              ) : (
                <p className="mt-3 text-sm text-muted">Şu an mentorluk vermiyor.</p>
              )}
            </section>

            {educationCard("lg:col-span-3")}

            <section aria-labelledby="contact-title" className="card card-pad lg:col-span-3">
              <h2 id="contact-title" className="section-title">
                İletişim
              </h2>
              {contacts.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Paylaşılmış iletişim bilgisi yok.</p>
              ) : (
                <ul className="mt-2 divide-y divide-rule">
                  {contacts.map((c) => {
                    const Icon = c.icon;
                    return (
                      <li key={c.href} className="py-3 last:pb-0">
                        <a
                          href={c.href}
                          {...(c.external ? { target: "_blank", rel: "noreferrer" } : {})}
                          className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
                        >
                          <Icon {...ICON} /> {c.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}

        {activeTab === "experience" && experienceCard("lg:col-span-6")}
        {activeTab === "education" && educationCard("lg:col-span-6")}
      </div>

      {/* Mentorluk talebi penceresi */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mentor-dialog-title"
            className="card card-pad w-full max-w-lg shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="mentor-dialog-title" className="section-title">
                Mentorluk talebi
              </h2>
              <button type="button" onClick={() => setIsModalOpen(false)} className="btn-ghost btn-sm -mr-2 -mt-1">
                Kapat
              </button>
            </div>

            <p className="mt-2 text-sm text-muted">
              {fullName} ile kariyer hedeflerin, projelerin ya da sektör hakkında konuşmak için kısa bir mesaj yaz.
            </p>

            {requestSent ? (
              <div className="alert alert-success mt-4" role="status">
                Talebin iletildi. Yanıt gelince Mentorluk sayfasındaki Taleplerim listesinde görürsün.
              </div>
            ) : (
              <form onSubmit={handleSendMentorshipRequest} className="mt-4">
                <label htmlFor="mentor-message" className="label">
                  Mesajın
                </label>
                <textarea
                  id="mentor-message"
                  required
                  rows={4}
                  value={mentorMessage}
                  onChange={(e) => setMentorMessage(e.target.value)}
                  placeholder="Kendini tanıt ve hangi konuda yol göstermesini istediğini yaz."
                  aria-describedby="mentor-message-hint"
                  className="input"
                />
                <p id="mentor-message-hint" className="hint">
                  Mentor mesajını ve profilini görecek.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                    İptal
                  </button>
                  <button type="submit" className="btn-primary">
                    Gönder
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
