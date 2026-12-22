/** GET /api/home cevabı: ana sayfa ve karşılama sayfası kullanır. */
export interface HomeData {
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
