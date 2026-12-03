/**
 * MailtrapProvider — Mailtrap Email Testing (sandbox) SMTP üzerinden gönderir.
 * Gönderilen e-postalar gerçek alıcıya gitmez; mailtrap.io'daki test gelen kutusuna düşer.
 *
 * .env:
 *   MAILTRAP_USER=...   (Mailtrap -> Email Testing -> Inboxes -> SMTP Settings -> Username)
 *   MAILTRAP_PASS=...   (aynı ekrandaki Password)
 *   MAILTRAP_HOST=sandbox.smtp.mailtrap.io   (varsayılan)
 *   MAILTRAP_PORT=2525                       (varsayılan)
 */
import nodemailer, { Transporter } from "nodemailer";
import { MailMessage, MailProvider, MailResult } from "../mail.types";

export class MailtrapProvider implements MailProvider {
  readonly name = "mailtrap";
  private transporter: Transporter | null = null;

  isConfigured(): boolean {
    return Boolean(process.env.MAILTRAP_USER && process.env.MAILTRAP_PASS);
  }

  private transport(): Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: process.env.MAILTRAP_HOST || "sandbox.smtp.mailtrap.io",
        port: Number(process.env.MAILTRAP_PORT || 2525),
        auth: { user: process.env.MAILTRAP_USER, pass: process.env.MAILTRAP_PASS },
      });
    }
    return this.transporter;
  }

  async send(message: MailMessage & { from: string }): Promise<MailResult> {
    const info = await this.transport().sendMail({
      from: message.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      headers: message.category ? { "X-Category": message.category } : undefined,
    });
    return { provider: this.name, messageId: info.messageId, accepted: info.accepted.length > 0 };
  }
}
