/**
 * NotifyService — Telegram bildirimi (dış servis: api.telegram.org).
 * Yeni ilan yayınlanınca seçilen sohbete kısa bir mesaj düşer.
 *
 * .env: TELEGRAM_BOT_TOKEN (BotFather verir), TELEGRAM_CHAT_ID. Boşsa bildirim gönderilmez.
 * Telegram çökerse ilan yine kaydedilir; hata terminale yazılır, bot token'ı asla yazılmaz.
 */
const TIMEOUT_MS = 5_000;

export class NotifyService {
  static isConfigured(): boolean {
    return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
  }

  /** Hiçbir zaman hata fırlatmaz; gönderildiyse true döner. */
  static async send(text: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    try {
      const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) console.error(`📣 Telegram bildirimi reddedildi (HTTP ${res.status})`);
      return res.ok;
    } catch (err: any) {
      // err.message yazılmaz: içinde token'lı adres geçebilir
      console.error(`📣 Telegram bildirimi gönderilemedi (${err?.name ?? "hata"})`);
      return false;
    }
  }

  static newJob(job: { title: string; company: string; location?: string | null }): Promise<boolean> {
    const place = job.location ? ` (${job.location})` : "";
    return this.send(`Yeni ilan: ${job.title} · ${job.company}${place}`);
  }
}
