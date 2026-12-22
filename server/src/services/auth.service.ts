import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomBytes, randomUUID } from "crypto";
import { Role } from "@prisma/client";
import prisma from "../prisma";
import { jwtSecret } from "../middlewares/auth";
import { RegisterInput } from "../validations/auth.validation";
import { MailService, clientUrl } from "./mail/mail.service";
import { AvatarService } from "./avatar/avatar.service";

/** Şifre sıfırlama bağlantısının geçerlilik süresi (dakika) */
export const RESET_TOKEN_MINUTES = 30;
/** E-posta doğrulama bağlantısının geçerlilik süresi (saat) */
export const VERIFY_TOKEN_HOURS = 24;
/** Aynı hesaba bu süreden sık doğrulama e-postası gitmez */
const RESEND_WAIT_MS = 60_000;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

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
    const expiresIn = (process.env.JWT_EXPIRES_IN || "1h") as jwt.SignOptions["expiresIn"];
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

    // Token dönmez: e-posta doğrulanmadan giriş yok. E-posta gitmezse kayıt yine başarılıdır.
    await this.sendVerification({ id: user.id, email: user.email, firstName: data.firstName });

    return { user: AvatarService.attach(user) };
  }

  /** Önceki bağlantıları geçersiz kılar, yeni token'ın özetini yazar, e-postayı arka planda gönderir. */
  private static async sendVerification(user: { id: string; email: string; firstName: string }): Promise<void> {
    const token = randomBytes(32).toString("hex");
    await prisma.$transaction([
      prisma.emailVerification.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
      prisma.emailVerification.create({
        data: {
          userId: user.id,
          tokenHash: sha256(token),
          expiresAt: new Date(Date.now() + VERIFY_TOKEN_HOURS * 3_600_000),
        },
      }),
    ]);
    void MailService.verifyEmail(user, clientUrl(`/verify-email?token=${token}`), VERIFY_TOKEN_HOURS);
  }

  /** E-postadaki bağlantı: süresi dolmuş, kullanılmış ya da bilinmeyen token -> 400 */
  static async verifyEmail(token: string): Promise<void> {
    const record = await prisma.emailVerification.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { include: { profile: true } } },
    });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw httpError(400, "Bu doğrulama bağlantısı geçersiz ya da süresi dolmuş. Yeni bir bağlantı iste.");
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
      prisma.emailVerification.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    const firstName = record.user.profile?.firstName || record.user.name?.split(" ")[0] || "";
    void MailService.welcome({ email: record.user.email, firstName, role: record.user.role });
  }

  /** Hesap yoksa, zaten doğrulanmışsa ya da az önce gönderildiyse sessizce döner: cevap hep aynıdır. */
  static async resendVerification(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email }, include: { profile: true } });
    if (!user || user.emailVerifiedAt) return;
    const recent = await prisma.emailVerification.findFirst({
      where: { userId: user.id, createdAt: { gt: new Date(Date.now() - RESEND_WAIT_MS) } },
    });
    if (recent) return;
    const firstName = user.profile?.firstName || user.name?.split(" ")[0] || "";
    await this.sendVerification({ id: user.id, email: user.email, firstName });
  }

  static async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    // Aynı mesaj: hangi alanın yanlış olduğunu söylemeyiz (hesap avcılığına karşı).
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw httpError(401, "E-posta ya da şifre hatalı.");
    }
    // Yalnızca doğru şifreden sonra söylenir; yoksa hesabın varlığı ele verilirdi.
    if (!user.emailVerifiedAt) throw httpError(403, "Önce e-postanı doğrulamalısın. Gelen kutundaki bağlantıya tıkla.");
    const publicUser = await prisma.user.findUnique({ where: { id: user.id }, select: PUBLIC_USER });
    return { token: this.generateToken(user), user: AvatarService.attach(publicUser!) };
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
    return AvatarService.attach(user, 160);
  }

  /**
   * Şifre sıfırlama isteği. Hesap olsa da olmasa da aynı cevap döner (hangi e-postaların
   * kayıtlı olduğu dışarıdan öğrenilemez). Hesap varsa:
   *   1. önceki kullanılmamış istekler geçersiz sayılır,
   *   2. 32 baytlık rastgele token üretilir, veritabanına yalnızca SHA-256 özeti yazılır,
   *   3. bağlantı e-postayla gönderilir (MailService -> Mailtrap).
   */
  static async forgotPassword(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email }, include: { profile: true } });
    if (!user) return;

    await prisma.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    const token = randomBytes(32).toString("hex");
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000),
      },
    });

    const firstName = user.profile?.firstName || user.name?.split(" ")[0] || "";
    // Beklenmez: cevap süresi hesabın var olup olmadığını ele vermesin
    void MailService.passwordReset(
      { email: user.email, firstName },
      clientUrl(`/reset-password?token=${token}`),
      RESET_TOKEN_MINUTES
    );
  }

  /** Bağlantıdaki token ile yeni şifre: süresi dolmuş, kullanılmış ya da bilinmeyen token -> 400 */
  static async resetPassword(token: string, password: string): Promise<void> {
    const reset = await prisma.passwordReset.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { include: { profile: true } } },
    });
    if (!reset || reset.usedAt || reset.expiresAt < new Date()) {
      throw httpError(400, "Bu sıfırlama bağlantısı geçersiz ya da süresi dolmuş. Yeni bir bağlantı iste.");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.$transaction([
      // Bağlantı e-postaya gittiği için adresin sahibi olduğunu da kanıtlar
      prisma.user.update({
        where: { id: reset.userId },
        data: { passwordHash, emailVerifiedAt: reset.user.emailVerifiedAt ?? new Date() },
      }),
      prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
    ]);

    const firstName = reset.user.profile?.firstName || reset.user.name?.split(" ")[0] || "";
    void MailService.passwordChanged({ email: reset.user.email, firstName });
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
