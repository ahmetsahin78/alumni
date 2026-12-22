"use client";

/** Ana sayfa. Bütün sayılar ve listeler veritabanından gelir: GET /api/home */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import { api } from "@/lib/api";

interface HomeData {
  totalAlumni: number;
  newThisWeek: number;
  mentors: number;
  openJobs: number;
  newJobs: number;
  eventCount: number;
  cohorts: { year: number; total: number; fresh: number }[];
  newMembers: {
    id: string;
    name: string | null;
    department: string | null;
    graduationYear: number | null;
    company: string | null;
    headline: string | null;
  }[];
  latestJobs: { id: number; title: string; company: string; location: string | null; createdAt: string }[];
  events: { id: string; title: string; location: string; eventDate: string }[];
}

/** shortcut: yıl başına en fazla 20 kare çizilir (sayı yine tam yazar); mezun sayısı artınca çubuğa geç. */
const MAX_SQUARES = 20;

const TZ = "Europe/Istanbul";
const datePart = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, ...options }).format(new Date(iso));

function ago(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? "bugün" : days === 1 ? "dün" : `${days} gün önce`;
}

const fmt = (n: number) => n.toLocaleString("tr-TR");

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api
      .get("/home")
      .then((res) => setData(res.data.data))
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  if (!data) {
    return (
      <>
        <header className="page-head">
          <div>
            <h1 className="page-title">Ağda bu hafta</h1>
            <p className="page-sub" role="status">
              {failed ? "Veriler alınamadı." : "Yükleniyor… Sunucu uykudaysa bu bir dakika sürebilir."}
            </p>
          </div>
        </header>
        {failed && (
          <button type="button" className="btn-primary" onClick={load}>
            Tekrar dene
          </button>
        )}
      </>
    );
  }

  const { totalAlumni, newThisWeek, mentors, openJobs, newJobs, eventCount, cohorts, newMembers, latestJobs, events } = data;
  const tallest = Math.min(MAX_SQUARES, Math.max(0, ...cohorts.map((c) => c.total)));
  const busiest = cohorts.reduce<HomeData["cohorts"][number] | null>((a, b) => (a && a.total > b.total ? a : b), null);

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-title">Ağda bu hafta</h1>
          <p className="page-sub">
            {fmt(newThisWeek)} yeni mezun katıldı, {fmt(newJobs)} yeni ilan yayında.
          </p>
        </div>
        <Link href="/alumni" className="btn-primary">
          Mezun dizinine git
        </Link>
      </header>

      <section aria-labelledby="ozet-baslik" className="mb-gap">
        <h2 id="ozet-baslik" className="sr-only">
          Özet
        </h2>
        <div className="kpi-strip">
          <div className="kpi">
            <p className="kpi-label">Kayıtlı mezun</p>
            <p className="kpi-value">{fmt(totalAlumni)}</p>
            <p className="kpi-note">bu hafta +{fmt(newThisWeek)}</p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Açık ilan</p>
            <p className="kpi-value">{fmt(openJobs)}</p>
            <p className="kpi-note">son 7 günde {fmt(newJobs)} yeni</p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Aktif mentor</p>
            <p className="kpi-value">{fmt(mentors)}</p>
            <p className="kpi-note">mentorluk veriyor</p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Yaklaşan etkinlik</p>
            <p className="kpi-value">{fmt(eventCount)}</p>
            <p className="kpi-note">{events[0] ? `ilki ${datePart(events[0].eventDate, { day: "numeric", month: "long" })}` : "takvim boş"}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-gap lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-gap">
          {/* İmza öğesi: mezuniyet yılı şeridi */}
          <section aria-labelledby="serit-baslik" className="card card-pad">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="serit-baslik" className="section-title">
                Mezuniyet yılı şeridi
              </h2>
              <p className="text-[13px] text-muted tabular-nums">
                {cohorts.length > 0 && `${cohorts[0].year}–${cohorts[cohorts.length - 1].year} · `}
                {fmt(totalAlumni)} mezun
              </p>
            </div>
            <p className="mt-1 text-sm text-muted">
              {busiest ? "Her kare bir mezun." : "Henüz doğrulanmış mezun yok."}
                {busiest && busiest.total > 1 && ` En kalabalık dönem ${busiest.year}, ${fmt(busiest.total)} kişiyle.`}
            </p>

            <div
              role="img"
              aria-label={`Mezuniyet yılına göre mezun sayısı: ${cohorts.map((c) => `${c.year} ${c.total}`).join(", ")}`}
              className="mt-6 flex items-end justify-around gap-1 sm:gap-2"
            >
              {cohorts.map((c) => {
                const shown = Math.min(c.total, MAX_SQUARES);
                return (
                  <div key={c.year} className="flex flex-col items-center">
                    <span className="mb-2 text-[12px] font-medium tabular-nums text-ink">{c.total}</span>
                    <div
                      className="flex flex-col-reverse items-center gap-[3px]"
                      style={{ minHeight: `calc(${tallest} * 15px)` }}
                    >
                      {Array.from({ length: shown }, (_, i) => (
                        <span
                          key={i}
                          className={`block h-[10px] w-[10px] rounded-[2px] sm:h-3 sm:w-3 ${
                            i >= shown - c.fresh ? "bg-accent" : "bg-accent-track"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="mt-2 border-t border-rule pt-2 text-[12px] tabular-nums text-muted">
                      <span className="sm:hidden">’{String(c.year).slice(2)}</span>
                      <span className="max-sm:hidden">{c.year}</span>
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted">
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-[2px] bg-accent-track" aria-hidden="true" />
                Kayıtlı mezun
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-[2px] bg-accent" aria-hidden="true" />
                Bu hafta katıldı ({fmt(newThisWeek)})
              </span>
            </div>
          </section>

          <section aria-labelledby="yeni-baslik" className="card">
            <div className="flex items-baseline justify-between gap-4 px-6 pb-3 pt-5 max-sm:px-4">
              <h2 id="yeni-baslik" className="section-title">
                Son katılan mezunlar
              </h2>
              <Link href="/alumni" className="text-sm text-accent hover:underline">
                Dizinde gör
              </Link>
            </div>
            <ul>
              {newMembers.map((m) => (
                <li
                  key={m.id}
                  className="flex min-h-16 items-center gap-3 border-t border-rule px-6 py-3 max-sm:px-4"
                >
                  <Avatar name={m.name ?? "Mezun"} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{m.name}</p>
                    <p className="truncate text-[13px] text-muted">{m.headline || m.company}</p>
                  </div>
                  <p className="text-right text-[13px] text-muted max-sm:hidden">{m.department}</p>
                  <span className="w-12 text-right text-[13px] tabular-nums text-muted">{m.graduationYear}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-gap">
          <section aria-labelledby="ilan-baslik" className="card">
            <h2 id="ilan-baslik" className="section-title px-6 pb-3 pt-5 max-sm:px-4">
              Yeni ilanlar
            </h2>
            <ul>
              {latestJobs.map((j) => (
                <li key={j.id} className="border-t border-rule">
                  <Link
                    href="/jobs"
                    className="block px-6 py-3 transition-colors hover:bg-raised max-sm:px-4"
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate text-sm font-medium text-ink">{j.title}</span>
                      <span className="shrink-0 text-[12px] tabular-nums text-muted">
                        {ago(j.createdAt)}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-muted">
                      {[j.company, j.location].filter(Boolean).join(" · ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-rule px-6 py-4 max-sm:px-4">
              <Link href="/jobs" className="btn-secondary w-full">
                Tüm ilanlar ({fmt(openJobs)})
              </Link>
            </div>
          </section>

          <section aria-labelledby="etkinlik-baslik" className="card">
            <h2 id="etkinlik-baslik" className="section-title px-6 pb-3 pt-5 max-sm:px-4">
              Yaklaşan etkinlikler
            </h2>
            <ul>
              {events.length === 0 && (
                <li className="border-t border-rule px-6 py-4 text-sm text-muted max-sm:px-4">
                  Takvimde yaklaşan etkinlik yok.
                </li>
              )}
              {events.map((e) => (
                <li key={e.id} className="border-t border-rule">
                  <Link
                    href="/events"
                    className="flex items-center gap-4 px-6 py-3 transition-colors hover:bg-raised max-sm:px-4"
                  >
                    <span className="flex w-10 shrink-0 flex-col items-center leading-none">
                      <span className="text-[20px] font-semibold tabular-nums text-accent">{datePart(e.eventDate, { day: "numeric" })}</span>
                      <span className="mt-1 text-[12px] text-muted">{datePart(e.eventDate, { month: "short" })}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">{e.title}</span>
                      <span className="mt-0.5 block truncate text-[13px] text-muted">
                        {e.location} · <span className="tabular-nums">{datePart(e.eventDate, { hour: "2-digit", minute: "2-digit" })}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
