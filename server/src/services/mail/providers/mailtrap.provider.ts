/**
 * MailtrapProvider — Mailtrap Email Sandbox SMTP üzerinden gönderir.
 * Gönderilen e-postalar gerçek alıcıya gitmez; mailtrap.io'daki sandbox gelen kutusuna düşer.
 *
 * .env:
 *   MAILTRAP_USER=...   (Mailtrap -> Email Sandboxes -> My Sandbox -> Integration -> Username)
 *   MAILTRAP_PASS=...   (aynı ekrandaki Password)
 *   MAILTRAP_HOST=sandbox.smtp.mailtrap.io   (varsayılan)
 *   MAILTRAP_PORT=2525                       (varsayılan)
 *
 * Ücretsiz plan arka arkaya gelen e-postaları "550 Too many emails per second" ile reddeder.
 * Bu yüzden gönderimler tek bir SIRAYA (queue) alınır: e-postalar birer birer gider ve
 * reddedilen e-posta artan aralıklarla (5 sn, 10 sn, 20 sn) yeniden denenir.
 */
import nodemailer, { Transporter } from "nodemailer";
import { MailMessage, MailProvider, MailResult } from "../mail.types";

const RETRY_DELAYS_MS = [5_000, 10_000, 20_000];
/** Mailtrap cevap vermezse her adımda en fazla bu kadar beklenir */
const TIMEOUT_MS = 5_000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class MailtrapProvider implements MailProvider {
  readonly name = "mailtrap";
  private transporter: Transporter | null = null;
  /** Önceki gönderim bitmeden sonraki başlamaz */
  private queue: Promise<unknown> = Promise.resolve();

  isConfigured(): boolean {
    return Boolean(process.env.MAILTRAP_USER && process.env.MAILTRAP_PASS);
  }

  private transport(): Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: process.env.MAILTRAP_HOST || "sandbox.smtp.mailtrap.io",
        port: Number(process.env.MAILTRAP_PORT || 2525),
        auth: { user: process.env.MAILTRAP_USER, pass: process.env.MAILTRAP_PASS },
        connectionTimeout: TIMEOUT_MS,
        greetingTimeout: TIMEOUT_MS,
        socketTimeout: TIMEOUT_MS,
      });
    }
    return this.transporter;
  }

  async verify(): Promise<void> {
    await this.transport().verify();
  }

  private async deliver(message: MailMessage & { from: string }): Promise<MailResult> {
    const mail = {
      from: message.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      headers: message.category ? { "X-Category": message.category } : undefined,
    };
    for (let attempt = 0; ; attempt++) {
      try {
        const info = await this.transport().sendMail(mail);
        return { provider: this.name, messageId: info.messageId, accepted: info.accepted.length > 0 };
      } catch (err: any) {
        const rateLimited = /too many emails per second/i.test(String(err?.message ?? err));
        if (!rateLimited || attempt >= RETRY_DELAYS_MS.length) throw err;
        await sleep(RETRY_DELAYS_MS[attempt]);
      }
    }
  }

  send(message: MailMessage & { from: string }): Promise<MailResult> {
    const result = this.queue.then(() => this.deliver(message));
    this.queue = result.catch(() => undefined); // bir hata sıradaki e-postaları durdurmasın
    return result;
  }
}
