import Link from "next/link";
import Avatar from "@/components/Avatar";

/* ------------------------------------------------------------------
 * Örnek veri (backend panosu hazır olana kadar). Ekrandaki her sayı
 * aşağıdaki dizilerden hesaplanır; ayrıca yazılmış sayı yoktur.
 * ------------------------------------------------------------------ */

/** Mezuniyet yılına göre kayıtlı mezun sayısı ve mentorluk veren mezunlar. */
const COHORTS = [
  { year: 2016, total: 4, mentors: 2 },
  { year: 2017, total: 5, mentors: 1 },
  { year: 2018, total: 6, mentors: 2 },
  { year: 2019, total: 5, mentors: 1 },
  { year: 2020, total: 7, mentors: 2 },
  { year: 2021, total: 6, mentors: 1 },
  { year: 2022, total: 8, mentors: 0 },
  { year: 2023, total: 7, mentors: 0 },
  { year: 2024, total: 6, mentors: 0 },
  { year: 2025, total: 9, mentors: 0 },
];

/** Bu hafta ağa katılan mezunlar (yukarıdaki toplamların içindedir). */
const NEW_MEMBERS = [
  { id: "n1", name: "Elif Yılmaz", department: "Bilgisayar Mühendisliği", year: 2025, role: "Backend Developer, Trendyol" },
  { id: "n2", name: "Burak Aydın", department: "İktisat", year: 2025, role: "Analist, Garanti BBVA" },
  { id: "n3", name: "Selin Koç", department: "Hukuk", year: 2025, role: "Stajyer avukat, Koç Hukuk" },
  { id: "n4", name: "Murat Şen", department: "İşletme", year: 2024, role: "Ürün uzmanı, Getir" },
  { id: "n5", name: "Deniz Arslan", department: "Matematik", year: 2022, role: "Veri bilimci, Insider" },
];

/** Açık ilanlar, en yeniden eskiye. */
const OPEN_JOBS = [
  { id: "j1", title: "Junior Backend Developer", company: "Trendyol", city: "İstanbul", daysAgo: 1 },
  { id: "j2", title: "Finans stajyeri", company: "Akbank", city: "İstanbul", daysAgo: 2 },
  { id: "j3", title: "Ürün yöneticisi", company: "FinScale", city: "Londra", daysAgo: 4 },
  { id: "j4", title: "Hukuk müşaviri yardımcısı", company: "Demir Hukuk Bürosu", city: "Ankara", daysAgo: 6 },
  { id: "j5", title: "Veri analisti", company: "Global Analytics", city: "İstanbul", daysAgo: 11 },
  { id: "j6", title: "Frontend Developer", company: "TechCorp", city: "Uzaktan", daysAgo: 15 },
  { id: "j7", title: "Makine öğrenmesi stajyeri", company: "Insider", city: "İstanbul", daysAgo: 21 },
];

/** Önümüzdeki 30 gündeki etkinlikler. */
const UPCOMING_EVENTS = [
  { id: "e1", title: "Mezunlar buluşması 2026", place: "Beyazıt, Merkez Kampüs", day: "28", month: "Kas", time: "18:30" },
  { id: "e2", title: "Kariyer sohbeti: ilk iş", place: "Çevrim içi", day: "4", month: "Ara", time: "20:00" },
  { id: "e3", title: "Hukuk mezunları kahvaltısı", place: "Avcılar Kampüsü", day: "13", month: "Ara", time: "10:00" },
];

const fmt = (n: number) => n.toLocaleString("tr-TR");

export default function HomePage() {
  const totalAlumni = COHORTS.reduce((sum, c) => sum + c.total, 0);
  const totalMentors = COHORTS.reduce((sum, c) => sum + c.mentors, 0);
  const newThisWeek = NEW_MEMBERS.length;
  const newJobsThisWeek = OPEN_JOBS.filter((j) => j.daysAgo <= 7).length;
  const latestJobs = OPEN_JOBS.slice(0, 4);
  const maxCohort = Math.max(...COHORTS.map((c) => c.total));
  const busiest = COHORTS.reduce((a, b) => (b.total >= a.total ? b : a));
  const firstYear = COHORTS[0].year;
  const lastYear = COHORTS[COHORTS.length - 1].year;

  return (
    <>
      <header className="page-head">
        <div>
          <h1 className="page-title">Ağda bu hafta</h1>
          <p className="page-sub">
            {fmt(newThisWeek)} yeni mezun katıldı, {fmt(newJobsThisWeek)} yeni ilan yayında.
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
            <p className="kpi-value">{fmt(OPEN_JOBS.length)}</p>
            <p className="kpi-note">son 7 günde {fmt(newJobsThisWeek)} yeni</p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Aktif mentor</p>
            <p className="kpi-value">{fmt(totalMentors)}</p>
            <p className="kpi-note">her {fmt(Math.round(totalAlumni / totalMentors))} mezundan biri</p>
          </div>
          <div className="kpi">
            <p className="kpi-label">Yaklaşan etkinlik</p>
            <p className="kpi-value">{fmt(UPCOMING_EVENTS.length)}</p>
            <p className="kpi-note">önümüzdeki 30 gün</p>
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
                {firstYear}–{lastYear} · {fmt(totalAlumni)} mezun
              </p>
            </div>
            <p className="mt-1 text-sm text-muted">
              Her kare bir mezun. En kalabalık dönem {busiest.year}, {fmt(busiest.total)} kişiyle.
            </p>

            <div
              role="img"
              aria-label={`Mezuniyet yılına göre mezun sayısı: ${COHORTS.map((c) => `${c.year} ${c.total}`).join(", ")}`}
              className="mt-6 grid grid-cols-10 items-end gap-1 sm:gap-2"
            >
              {COHORTS.map((c) => {
                const fresh = NEW_MEMBERS.filter((m) => m.year === c.year).length;
                return (
                  <div key={c.year} className="flex flex-col items-center">
                    <span className="mb-2 text-[12px] font-medium tabular-nums text-ink">{c.total}</span>
                    <div
                      className="flex flex-col-reverse items-center gap-[3px]"
                      style={{ minHeight: `calc(${maxCohort} * 15px)` }}
                    >
                      {Array.from({ length: c.total }, (_, i) => (
                        <span
                          key={i}
                          className={`block h-[10px] w-[10px] rounded-[2px] sm:h-3 sm:w-3 ${
                            i >= c.total - fresh ? "bg-accent" : "bg-accent-track"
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
                Bu hafta katılanlar
              </h2>
              <Link href="/alumni" className="text-sm text-accent hover:underline">
                Dizinde gör
              </Link>
            </div>
            <ul>
              {NEW_MEMBERS.map((m) => (
                <li
                  key={m.id}
                  className="flex min-h-16 items-center gap-3 border-t border-rule px-6 py-3 max-sm:px-4"
                >
                  <Avatar name={m.name} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{m.name}</p>
                    <p className="truncate text-[13px] text-muted">{m.role}</p>
                  </div>
                  <p className="text-right text-[13px] text-muted max-sm:hidden">{m.department}</p>
                  <span className="w-12 text-right text-[13px] tabular-nums text-muted">{m.year}</span>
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
                        {j.daysAgo === 1 ? "dün" : `${j.daysAgo} gün önce`}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-muted">
                      {j.company} · {j.city}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-rule px-6 py-4 max-sm:px-4">
              <Link href="/jobs" className="btn-secondary w-full">
                Tüm ilanlar ({fmt(OPEN_JOBS.length)})
              </Link>
            </div>
          </section>

          <section aria-labelledby="etkinlik-baslik" className="card">
            <h2 id="etkinlik-baslik" className="section-title px-6 pb-3 pt-5 max-sm:px-4">
              Yaklaşan etkinlikler
            </h2>
            <ul>
              {UPCOMING_EVENTS.map((e) => (
                <li key={e.id} className="border-t border-rule">
                  <Link
                    href="/events"
                    className="flex items-center gap-4 px-6 py-3 transition-colors hover:bg-raised max-sm:px-4"
                  >
                    <span className="flex w-10 shrink-0 flex-col items-center leading-none">
                      <span className="text-[20px] font-semibold tabular-nums text-accent">{e.day}</span>
                      <span className="mt-1 text-[12px] text-muted">{e.month}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">{e.title}</span>
                      <span className="mt-0.5 block truncate text-[13px] text-muted">
                        {e.place} · <span className="tabular-nums">{e.time}</span>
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
