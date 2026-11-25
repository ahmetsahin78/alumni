import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { Role } from "@prisma/client";
import prisma from "../prisma";
import { jwtSecret } from "../middlewares/auth";
import { RegisterInput } from "../validations/auth.validation";

function httpError(statusCode: number, message: string) {
  const error: any = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/** İstemciye dönen, şifre özeti içermeyen kullanıcı özeti */
const PUBLIC_USER = {
  id: true,
  email: true,
  name: true,
  role: true,
  isVerified: true,
  department: true,
  graduationYear: true,
  company: true,
  avatarUrl: true,
  createdAt: true,
  profile: true,
} as const;

export class AuthService {
  /** Her token'a benzersiz bir kimlik (jti) verilir; logout bu kimliği iptal eder. */
  private static generateToken(user: { id: string; email: string; role: Role }) {
    const expiresIn = (process.env.JWT_EXPIRES_IN || "7d") as jwt.SignOptions["expiresIn"];
    return jwt.sign({ id: user.id, email: user.email, role: user.role }, jwtSecret(), {
      expiresIn,
      jwtid: randomUUID(),
    });
  }

  static async register(data: RegisterInput) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw httpError(409, "Bu e-posta ile kayıtlı bir hesap var. Giriş yapmayı dene.");

    const passwordHash = await bcrypt.hash(data.password, 10);
    const role = data.role === "ALUMNI" ? Role.ALUMNI : Role.STUDENT;

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: `${data.firstName} ${data.lastName}`,
        role,
        department: data.department,
        graduationYear: data.graduationYear,
        company: data.company || null,
        // Öğrenciler hemen aktif; mezun hesapları yönetici doğrulamasını bekler.
        isVerified: role === Role.STUDENT,
        profile: {
          create: {
            firstName: data.firstName,
            lastName: data.lastName,
            headline: data.headline || null,
            location: data.location || null,
          },
        },
        academicHistories: {
          create: {
            university: "İstanbul Üniversitesi",
            faculty: "—",
            department: data.department,
            startYear: data.graduationYear - 4,
            graduationYear: data.graduationYear,
          },
        },
      },
      select: PUBLIC_USER,
    });

    return { token: this.generateToken(user), user };
  }

  static async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    // Aynı mesaj: hangi alanın yanlış olduğunu söylemeyiz (hesap avcılığına karşı).
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw httpError(401, "E-posta ya da şifre hatalı.");
    }
    const publicUser = await prisma.user.findUnique({ where: { id: user.id }, select: PUBLIC_USER });
    return { token: this.generateToken(user), user: publicUser! };
  }

  static async getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...PUBLIC_USER,
        academicHistories: { orderBy: { graduationYear: "desc" } },
        workExperiences: { orderBy: { startDate: "desc" } },
        _count: { select: { jobPostings: true, applications: true } },
      },
    });
    if (!user) throw httpError(404, "Kullanıcı bulunamadı.");
    return user;
  }

  static async updateProfile(userId: string, data: Record<string, any>) {
    const { company, ...profileData } = data;
    const current = await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
    if (!current) throw httpError(404, "Kullanıcı bulunamadı.");

    const firstName = profileData.firstName ?? current.profile?.firstName ?? current.name?.split(" ")[0] ?? "";
    const lastName =
      profileData.lastName ?? current.profile?.lastName ?? current.name?.split(" ").slice(1).join(" ") ?? "";

    await prisma.user.update({
      where: { id: userId },
      data: {
        name: `${firstName} ${lastName}`.trim(),
        ...(company !== undefined ? { company: company || null } : {}),
        profile: {
          upsert: {
            create: { firstName, lastName, ...profileData },
            update: profileData,
          },
        },
      },
    });
    return this.getCurrentUser(userId);
  }
}
