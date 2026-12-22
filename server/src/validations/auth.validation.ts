import { z } from "zod";

const currentYear = new Date().getFullYear();

/**
 * Kayıt formu (POST /api/auth/register).
 * Kendi kendine kayıtta yalnızca STUDENT ve ALUMNI seçilebilir; FACULTY ve ADMIN
 * rolleri sadece yönetim panelinden bir yönetici tarafından verilir (ddd.md -> Roller).
 */
export const registerSchema = z.object({
  firstName: z.string().trim().min(2, "Ad en az 2 karakter olmalı."),
  lastName: z.string().trim().min(2, "Soyad en az 2 karakter olmalı."),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta adresi gir."),
  password: z
    .string()
    .min(8, "Şifre en az 8 karakter olmalı.")
    .regex(/[A-Za-zÇĞİÖŞÜçğıöşü]/, "Şifrede en az bir harf olmalı.")
    .regex(/\d/, "Şifrede en az bir rakam olmalı."),
  role: z.enum(["STUDENT", "ALUMNI"], {
    errorMap: () => ({ message: "Hesap türü 'STUDENT' ya da 'ALUMNI' olmalı." }),
  }),
  department: z.string().trim().min(2, "Bölüm seç."),
  graduationYear: z.coerce
    .number()
    .int()
    .min(1950, "Mezuniyet yılı 1950'den küçük olamaz.")
    .max(currentYear + 6, `Mezuniyet yılı ${currentYear + 6}'dan büyük olamaz.`),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  headline: z.string().trim().max(160).optional().or(z.literal("")),
  location: z.string().trim().max(80).optional().or(z.literal("")),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "Devam etmek için kullanım koşullarını kabul etmelisin." }),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>;

const passwordRule = z
  .string()
  .min(8, "Şifre en az 8 karakter olmalı.")
  .regex(/[A-Za-zÇĞİÖŞÜçğıöşü]/, "Şifrede en az bir harf olmalı.")
  .regex(/\d/, "Şifrede en az bir rakam olmalı.");

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta adresi gir."),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(32, "Sıfırlama bağlantısı geçersiz."),
  password: passwordRule,
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(32, "Doğrulama bağlantısı geçersiz."),
});

export const mailTestSchema = z.object({
  to: z.string().trim().toLowerCase().email("Geçerli bir e-posta adresi gir.").optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta adresi gir."),
  password: z.string().min(1, "Şifre zorunlu."),
});

/** Kullanıcının kendi profilini güncellemesi (PATCH /api/auth/me) */
export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(2).optional(),
  lastName: z.string().trim().min(2).optional(),
  headline: z.string().trim().max(160).optional().nullable(),
  bio: z.string().trim().max(1000).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  location: z.string().trim().max(80).optional().nullable(),
  company: z.string().trim().max(120).optional().nullable(),
  linkedinUrl: z.string().url("Geçerli bir bağlantı gir.").optional().nullable().or(z.literal("")),
  githubUrl: z.string().url("Geçerli bir bağlantı gir.").optional().nullable().or(z.literal("")),
  isMentor: z.boolean().optional(),
  mentorshipTopics: z.string().trim().max(200).optional().nullable(),
});

export const changeRoleSchema = z.object({
  role: z.enum(["STUDENT", "ALUMNI", "FACULTY", "ADMIN"], {
    errorMap: () => ({ message: "Rol STUDENT, ALUMNI, FACULTY ya da ADMIN olmalı." }),
  }),
});
