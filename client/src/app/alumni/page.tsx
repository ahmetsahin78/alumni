"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { api, MOCK_ALUMNI } from "@/lib/api";
import Avatar from "@/components/Avatar";

const DEPARTMENTS = ["Bilgisayar Mühendisliği", "İktisat", "Hukuk", "Matematik", "İşletme"];
const YEARS = ["2024", "2023", "2022", "2021", "2020", "2019", "2018", "2017"];
const INDUSTRIES = ["Teknoloji", "Finans", "Hukuk / Danışmanlık", "Sağlık"];

/** Listede gösterilecek alanları tek yerde türetir. */
function summarize(alumni: any) {
  const p = alumni.profile ?? {};
  const name = `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim();
  const job =
    alumni.workExperiences?.find((w: any) => w.isCurrent) ?? alumni.workExperiences?.[0];
  const edu = alumni.academicHistories?.[0];
  return {
    name,
    title: job?.position || p.headline || "İstanbul Üniversitesi mezunu",
    company: job?.company || "—",
    department: edu?.department || "—",
    year: edu?.graduationYear ?? "—",
    city: p.location ? String(p.location).split(",")[0] : "—",
    isMentor: Boolean(p.isMentor),
    avatarUrl: alumni.avatarUrl ?? null,
  };
}

export default function AlumniDirectoryPage() {
  const [alumniList, setAlumniList] = useState<any[]>(MOCK_ALUMNI);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("");
  const [onlyMentors, setOnlyMentors] = useState(false);

  useEffect(() => {
    fetchAlumni();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDept, selectedYear, selectedIndustry, onlyMentors]);

  const fetchAlumni = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (selectedDept) params.append("department", selectedDept);
      if (selectedYear) params.append("graduationYear", selectedYear);
      if (selectedIndustry) params.append("industry", selectedIndustry);
      if (onlyMentors) params.append("isMentor", "true");

      const res = await api.get(`/alumni?${params.toString()}`);
      if (res.data?.data && res.data.data.length > 0) {
        setAlumniList(res.data.data);
      } else {
        // API boş döndüyse (ya da geliştirme ortamındaysak) örnek veriyi yerelde süz
        let filtered = [...MOCK_ALUMNI];
        if (searchTerm) {
          const q = searchTerm.toLowerCase();
          filtered = filtered.filter(
            (a) =>
              a.profile.firstName.toLowerCase().includes(q) ||
              a.profile.lastName.toLowerCase().includes(q) ||
              a.profile.headline?.toLowerCase().includes(q) ||
              a.academicHistories[0]?.department.toLowerCase().includes(q) ||
              a.workExperiences[0]?.company.toLowerCase().includes(q)
          );
        }
        if (selectedDept) {
          filtered = filtered.filter((a) => a.academicHistories[0]?.department === selectedDept);
        }
        if (selectedYear) {
          filtered = filtered.filter((a) => a.academicHistories[0]?.graduationYear === Number(selectedYear));
        }
        if (selectedIndustry) {
          filtered = filtered.filter((a) => a.workExperiences[0]?.industry === selectedIndustry);
        }
        if (onlyMentors) {
          filtered = filtered.filter((a) => a.profile.isMentor);
        }
        setAlumniList(filtered);
      }
    } catch (error) {
      // API'ye ulaşılamazsa örnek veriyi yerelde süz
      let filtered = [...MOCK_ALUMNI];
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        filtered = filtered.filter(
          (a) =>
            a.profile.firstName.toLowerCase().includes(q) ||
            a.profile.lastName.toLowerCase().includes(q) ||
            a.profile.headline?.toLowerCase().includes(q)
        );
      }
      if (selectedDept) {
        filtered = filtered.filter((a) => a.academicHistories[0]?.department === selectedDept);
      }
      if (selectedYear) {
        filtered = filtered.filter((a) => a.academicHistories[0]?.graduationYear === Number(selectedYear));
      }
      if (onlyMentors) {
        filtered = filtered.filter((a) => a.profile.isMentor);
      }
      setAlumniList(filtered);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAlumni();
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedDept("");
    setSelectedYear("");
    setSelectedIndustry("");
    setOnlyMentors(false);
    setAlumniList(MOCK_ALUMNI);
  };

  const hasFilters = Boolean(searchTerm || selectedDept || selectedYear || selectedIndustry || onlyMentors);
  const rows = alumniList.map((a) => ({ id: a.id, ...summarize(a) }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Mezun dizini</h1>
          <p className="page-sub">
            İÜ mezunlarını bölüme, mezuniyet yılına ya da çalıştığı sektöre göre bul.
          </p>
        </div>
        <Link href="/mentorship" className="btn-secondary">
          Mentorları gör
        </Link>
      </div>

      {/* Arama ve filtre çubuğu */}
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="mb-4 flex flex-wrap items-center gap-3"
      >
        <div className="relative w-full sm:w-[300px]">
          <Search
            size={16}
            strokeWidth={1.6}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            enterKeyHint="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="İsim, unvan, şirket veya bölüm"
            aria-label="Mezun ara"
            className="input pl-9"
          />
        </div>
        <button type="submit" className="sr-only">
          Ara
        </button>

        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          aria-label="Bölüm"
          className="input w-auto max-sm:flex-1"
        >
          <option value="">Tüm bölümler</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          aria-label="Mezuniyet yılı"
          className="input w-auto tabular-nums max-sm:flex-1"
        >
          <option value="">Tüm yıllar</option>
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          value={selectedIndustry}
          onChange={(e) => setSelectedIndustry(e.target.value)}
          aria-label="Sektör"
          className="input w-auto max-sm:flex-1"
        >
          <option value="">Tüm sektörler</option>
          {INDUSTRIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <label className="flex h-9 cursor-pointer select-none items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={onlyMentors}
            onChange={(e) => setOnlyMentors(e.target.checked)}
            className="h-4 w-4 rounded border-control accent-[var(--accent)]"
          />
          Yalnızca mentorlar
        </label>

        <div className="ml-auto flex items-center gap-3">
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-ghost btn-sm">
              Filtreleri temizle
            </button>
          )}
          <span className="text-sm text-muted tabular-nums" aria-live="polite">
            {loading ? "Yükleniyor…" : `${rows.length} mezun`}
          </span>
        </div>
      </form>

      <section aria-labelledby="alumni-list-title" className="card overflow-hidden">
        <h2 id="alumni-list-title" className="sr-only">
          Mezun listesi
        </h2>

        {rows.length === 0 ? (
          <div className="card-pad flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">Aradığın ölçütlere uyan mezun yok.</p>
            <button type="button" onClick={clearFilters} className="btn-secondary">
              Filtreleri temizle
            </button>
          </div>
        ) : (
          <>
            {/* Geniş ekran: tablo */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="table">
                <thead>
                  <tr>
                    <th className="w-[34%]">Mezun</th>
                    <th>Bölüm</th>
                    <th className="num">Mezuniyet</th>
                    <th>Şirket</th>
                    <th>Şehir</th>
                    <th>
                      <span className="sr-only">Profil</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="h-16">
                        <div className="flex items-center gap-3">
                          <Avatar name={r.name} size={32} src={r.avatarUrl} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-semibold text-ink">{r.name}</span>
                              {r.isMentor && <span className="pill-accent">Mentor</span>}
                            </div>
                            <div className="truncate text-[13px] text-muted">{r.title}</div>
                          </div>
                        </div>
                      </td>
                      <td>{r.department}</td>
                      <td className="num">{r.year}</td>
                      <td>{r.company}</td>
                      <td>{r.city}</td>
                      <td className="text-right">
                        <Link
                          href={`/alumni/${r.id}`}
                          className="text-sm font-medium text-accent hover:underline"
                          aria-label={`${r.name} profili`}
                        >
                          Profil
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Telefon: iki satırlı liste */}
            <ul className="divide-y divide-rule sm:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/alumni/${r.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-raised"
                  >
                    <Avatar name={r.name} size={32} src={r.avatarUrl} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate font-semibold text-ink">{r.name}</span>
                        <span className="shrink-0 text-[13px] text-muted tabular-nums">{r.year}</span>
                      </div>
                      <div className="truncate text-[13px] text-muted">
                        {r.company} · {r.department}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
