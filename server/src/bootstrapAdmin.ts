import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import prisma from "./prisma";

/**
 * Sunucuda terminal yoktur: ilk yönetici ADMIN_EMAIL / ADMIN_PASSWORD ortam değişkenlerinden açılır.
 * Hesap zaten varsa dokunulmaz (şifresi her deploy'da sıfırlanmasın).
 */
export async function bootstrapAdmin(): Promise<boolean> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return false;
  if (password.length < 8) {
    console.error("ADMIN_PASSWORD en az 8 karakter olmalı; yönetici oluşturulmadı.");
    return false;
  }
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return false;

  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(password, 10),
      name: "Sistem Yöneticisi",
      role: Role.ADMIN,
      isVerified: true,
      emailVerifiedAt: new Date(),
      profile: { create: { firstName: "Sistem", lastName: "Yöneticisi" } },
    },
  });
  console.log("👤 İlk yönetici ADMIN_EMAIL ile oluşturuldu.");
  return true;
}
