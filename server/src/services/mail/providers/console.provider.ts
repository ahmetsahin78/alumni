/**
 * ConsoleProvider — e-postayı göndermez, terminale yazar ve bellekte son 50 mesajı tutar.
 * Mailtrap ayarları yokken (geliştirme, CI, testler) devreye girer; testler outbox'tan
 * şifre sıfırlama bağlantısını okuyabilir.
 */
import { randomUUID } from "crypto";
import { MailMessage, MailProvider, MailResult } from "../mail.types";

export interface StoredMail extends MailMessage {
  from: string;
  id: string;
  sentAt: string;
}

export class ConsoleProvider implements MailProvider {
  readonly name = "console";
  readonly outbox: StoredMail[] = [];

  isConfigured(): boolean {
    return true;
  }

  async verify(): Promise<void> {}

  async send(message: MailMessage & { from: string }): Promise<MailResult> {
    const stored: StoredMail = { ...message, id: randomUUID(), sentAt: new Date().toISOString() };
    this.outbox.unshift(stored);
    this.outbox.length = Math.min(this.outbox.length, 50);
    if (process.env.NODE_ENV !== "test") {
      console.log(`✉️  [console mail] -> ${message.to} · ${message.subject}\n${message.text}\n`);
    }
    return { provider: this.name, messageId: stored.id, accepted: true };
  }
}
