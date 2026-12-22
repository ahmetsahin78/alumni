/**
 * HealthService — /api/health'in "checks" bölümü: veritabanı ve dış servisler.
 * Bir kontrol "error" ise uç nokta 503 döner. Ayarlanmamış Telegram hata sayılmaz.
 */
import prisma from "../prisma";
import { MailService } from "./mail/mail.service";
import { NotifyService } from "./notify/notify.service";

type Check = { status: "ok" | "error" | "not configured"; detail?: string };

const TIMEOUT_MS = 5_000;
// Render bu adresi birkaç saniyede bir yoklar; her seferinde Mailtrap'e bağlanmayalım.
const MAIL_CACHE_OK_MS = 5 * 60_000;
const MAIL_CACHE_ERROR_MS = 30_000;

let mailCache: { check: Check; until: number } | null = null;

async function probe(run: () => Promise<unknown>, detail?: string): Promise<Check> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS);
  });
  try {
    await Promise.race([run(), timeout]);
    return { status: "ok", detail };
  } catch {
    // Ayrıntı istemciye verilmez (bağlantı adresi, kullanıcı adı sızmasın)
    return { status: "error", detail };
  } finally {
    clearTimeout(timer);
  }
}

async function mailCheck(): Promise<Check> {
  if (mailCache && mailCache.until > Date.now()) return mailCache.check;
  const check = await probe(() => MailService.verify(), MailService.status().provider);
  mailCache = { check, until: Date.now() + (check.status === "ok" ? MAIL_CACHE_OK_MS : MAIL_CACHE_ERROR_MS) };
  return check;
}

export class HealthService {
  static async checks(): Promise<{ ok: boolean; checks: Record<string, Check> }> {
    const [database, mail] = await Promise.all([probe(() => prisma.$queryRaw`SELECT 1`), mailCheck()]);
    const telegram: Check = { status: NotifyService.isConfigured() ? "ok" : "not configured" };
    const checks = { database, mail, telegram };
    return { ok: Object.values(checks).every((c) => c.status !== "error"), checks };
  }

  /** Testler için */
  static clearCache(): void {
    mailCache = null;
  }
}
