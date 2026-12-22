import prisma from "../prisma";
import { Role } from "@prisma/client";
import { AvatarService } from "./avatar/avatar.service";

export class AdminService {
  static async getStatistics() {
    const [
      totalUsers,
      totalAlumni,
      totalStudents,
      totalMentors,
      totalJobs,
      totalEvents,
      unverifiedAlumni,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: Role.ALUMNI } }),
      prisma.user.count({ where: { role: Role.STUDENT } }),
      prisma.profile.count({ where: { isMentor: true } }),
      prisma.jobPosting.count({ where: { isActive: true } }),
      prisma.event.count(),
      prisma.user.count({ where: { role: Role.ALUMNI, isVerified: false } }),
    ]);

    // Employed Alumni: have at least one active work experience
    const employedAlumniCount = await prisma.user.count({
      where: {
        role: Role.ALUMNI,
        workExperiences: {
          some: { isCurrent: true },
        },
      },
    });

    const employmentRate =
      totalAlumni > 0 ? Math.round((employedAlumniCount / totalAlumni) * 100) : 0;

    // Industry Distribution
    const workExperiences = await prisma.workExperience.findMany({
      where: { isCurrent: true },
      select: { industry: true, company: true },
    });

    const industryMap: Record<string, number> = {};
    const companyMap: Record<string, number> = {};

    workExperiences.forEach((exp) => {
      if (exp.industry) {
        industryMap[exp.industry] = (industryMap[exp.industry] || 0) + 1;
      }
      if (exp.company) {
        companyMap[exp.company] = (companyMap[exp.company] || 0) + 1;
      }
    });

    const industryDistribution = Object.entries(industryMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const topCompanies = Object.entries(companyMap)
      .map(([company, count]) => ({ company, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Graduation Years Distribution
    const academicHistories = await prisma.academicHistory.findMany({
      select: { graduationYear: true },
    });

    const yearMap: Record<number, number> = {};
    academicHistories.forEach((ah) => {
      yearMap[ah.graduationYear] = (yearMap[ah.graduationYear] || 0) + 1;
    });

    const graduationYearDistribution = Object.entries(yearMap)
      .map(([year, count]) => ({ year: Number(year), count }))
      .sort((a, b) => a.year - b.year);

    return {
      overview: {
        totalUsers,
        totalAlumni,
        totalStudents,
        totalMentors,
        totalJobs,
        totalEvents,
        employedAlumniCount,
        employmentRate,
        unverifiedAlumni,
      },
      charts: {
        industryDistribution,
        topCompanies,
        graduationYearDistribution,
      },
    };
  }

  static async getPendingUsers() {
    return prisma.user.findMany({
      where: { isVerified: false },
      omit: { passwordHash: true },
      include: {
        profile: true,
        academicHistories: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async verifyUser(userId: string, isVerified: boolean) {
    return prisma.user.update({
      where: { id: userId },
      data: { isVerified },
      omit: { passwordHash: true },
      include: { profile: true },
    });
  }

  /** E-postası ulaşmayan üye için elle onay. Zaten doğrulanmışsa tarih değişmez. */
  static async approveEmail(userId: string) {
    await prisma.user.updateMany({ where: { id: userId, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, emailVerifiedAt: true } });
    if (!user) {
      const e: any = new Error("Kullanıcı bulunamadı.");
      e.statusCode = 404;
      throw e;
    }
    return user;
  }

  /** Yönetim paneli kullanıcı listesi: arama + rol filtresi */
  static async listUsers(search?: string, role?: Role) {
    const q = search?.trim();
    const users = await prisma.user.findMany({
      where: {
        ...(role ? { role } : {}),
        ...(q
          ? {
              OR: [
                { email: { contains: q, mode: "insensitive" } },
                { name: { contains: q, mode: "insensitive" } },
                { department: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isVerified: true,
        emailVerifiedAt: true,
        department: true,
        graduationYear: true,
        company: true,
        avatarUrl: true,
        createdAt: true,
        _count: { select: { jobPostings: true, applications: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return users.map((u) => AvatarService.attach(u, 64));
  }

  /** Son yöneticinin rolü düşürülemez ya da silinemez (sistem yöneticisiz kalmasın). */
  private static async assertNotLastAdmin(userId: string) {
    const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!target) {
      const e: any = new Error("Kullanıcı bulunamadı.");
      e.statusCode = 404;
      throw e;
    }
    if (target.role === Role.ADMIN && (await prisma.user.count({ where: { role: Role.ADMIN } })) <= 1) {
      const e: any = new Error("Sistemdeki son yöneticinin rolü değiştirilemez ya da silinemez.");
      e.statusCode = 409;
      throw e;
    }
  }

  static async updateUserRole(userId: string, role: Role) {
    if (role !== Role.ADMIN) await this.assertNotLastAdmin(userId);
    return prisma.user.update({
      where: { id: userId },
      data: { role, ...(role === Role.ADMIN || role === Role.FACULTY ? { isVerified: true } : {}) },
      select: { id: true, email: true, name: true, role: true, isVerified: true },
    });
  }

  static async deleteUser(userId: string) {
    await this.assertNotLastAdmin(userId);
    await prisma.user.delete({ where: { id: userId } });
  }
}
