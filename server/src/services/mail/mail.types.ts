/**
 * Dış servis katmanı — e-posta.
 *
 *   Controller  ──►  MailService  ──►  MailProvider (arayüz)
 *   (HTTP)           (ne gönderilir:     ├─ MailtrapProvider  (SMTP, sandbox.smtp.mailtrap.io)
 *                     şablon, alıcı)     └─ ConsoleProvider   (geliştirme / test: terminale yazar)
 *
 * Controller ve servis, hangi sağlayıcının kullanıldığını bilmez. Sağlayıcı değiştirmek
 * (ör. Mailtrap -> SendGrid) için yalnızca yeni bir MailProvider yazılır.
 */

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Mailtrap'te gelen kutusunda filtrelemek için (welcome, password-reset, test) */
  category?: string;
}

export interface MailResult {
  provider: string;
  messageId?: string;
  accepted: boolean;
}

export interface MailProvider {
  readonly name: string;
  /** Sağlayıcının çalışması için gereken ayarlar (.env) var mı? */
  isConfigured(): boolean;
  send(message: MailMessage & { from: string }): Promise<MailResult>;
  /** Sunucuya bağlanıp giriş yapar, e-posta göndermez (/api/health). Ulaşılamazsa hata fırlatır. */
  verify(): Promise<void>;
}
