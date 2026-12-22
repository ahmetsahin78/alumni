import { Role } from "@prisma/client";
import prisma from "../prisma";

const DAY_MS = 86_400_000;

/** Ana sayfa özeti (GET /api/home). Herkese açık olduğu için e-posta gibi alanlar dönmez. */
export class HomeService {
  static async summary() {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    // Dizinde görünen mezunlar: yönetici doğrulamasından geçmiş hesaplar
    const alumni = { role: Role.ALUMNI, isVerified: true };
    const upcoming = { eventDate: { gte: now } };

    const [totalAlumni, newThisWeek, byYear, freshByYear, newMembers, mentors, openJobs, newJobs, latestJobs, eventCount, events] =
      await Promise.all([
        prisma.user.count({ where: alumni }),
        prisma.user.count({ where: { ...alumni, createdAt: { gte: weekAgo } } }),
        prisma.user.groupBy({
          by: ["graduationYear"],
          where: { ...alumni, graduationYear: { not: null } },
          _count: { _all: true },
          orderBy: { graduationYear: "desc" },
          take: 10,
        }),
        prisma.user.groupBy({
          by: ["graduationYear"],
          where: { ...alumni, createdAt: { gte: weekAgo } },
          _count: { _all: true },
        }),
        prisma.user.findMany({
          where: alumni,
          orderBy: { createdAt: "desc" },
          take: 5,
          select: {
            id: true,
            name: true,
            department: true,
            graduationYear: true,
            company: true,
            profile: { select: { headline: true } },
          },
        }),
        prisma.user.count({ where: { isVerified: true, profile: { isMentor: true } } }),
        prisma.jobPosting.count({ where: { isActive: true } }),
        prisma.jobPosting.count({ where: { isActive: true, createdAt: { gte: weekAgo } } }),
        prisma.jobPosting.findMany({
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          take: 4,
          select: { id: true, title: true, company: true, location: true, createdAt: true },
        }),
        prisma.event.count({ where: upcoming }),
        prisma.event.findMany({
          where: upcoming,
          orderBy: { eventDate: "asc" },
          take: 3,
          select: { id: true, title: true, location: true, eventDate: true },
        }),
      ]);

    const fresh = new Map(freshByYear.map((g) => [g.graduationYear, g._count._all]));
    return {
      totalAlumni,
      newThisWeek,
      mentors,
      openJobs,
      newJobs,
      eventCount,
      cohorts: byYear
        .map((g) => ({ year: g.graduationYear as number, total: g._count._all, fresh: fresh.get(g.graduationYear) ?? 0 }))
        .reverse(),
      newMembers: newMembers.map(({ profile, ...u }) => ({ ...u, headline: profile?.headline ?? null })),
      latestJobs,
      events,
    };
  }
}
