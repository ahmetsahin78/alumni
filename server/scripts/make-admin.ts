/**
 * Kayıtlı bir hesaba ADMIN rolü verir (ilk yöneticiyi atamak için).
 *
 *   npm run make-admin -- ahmet.sahin@istanbul.edu.tr
 *
 * Sonraki yöneticiler yönetim panelinden (/admin -> Kullanıcılar -> Rol) atanabilir.
 */
import prisma from "../src/prisma";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Kullanım: npm run make-admin -- <e-posta>");
    process.exit(1);
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`'${email}' ile kayıtlı hesap yok. Önce /register sayfasından kayıt ol.`);
    process.exit(1);
  }
  await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN", isVerified: true, emailVerifiedAt: user.emailVerifiedAt ?? new Date() } });
  console.log(`${user.name ?? email} artık ADMIN. Yönetim paneline girmek için çıkış yapıp tekrar giriş yap.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
