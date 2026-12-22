/**
 * MailService — uygulamanın gönderdiği e-postalar (ne, kime, hangi şablonla).
 *
 * Sağlayıcı seçimi (.env):
 *   MAIL_PROVIDER=mailtrap  -> MailtrapProvider (MAILTRAP_USER / MAILTRAP_PASS gerekli)
 *   MAIL_PROVIDER=console   -> ConsoleProvider (terminale yazar)
 *   boş                     -> Mailtrap ayarlıysa mailtrap, değilse console
 * Testlerde (NODE_ENV=test) her zaman console kullanılır: test e-postası gerçek gelen kutusuna düşmez.
 */
import { MailMessage, MailProvider, MailResult } from "./mail.types";
import { MailtrapProvider } from "./providers/mailtrap.provider";
import { ConsoleProvider } from "./providers/console.provider";

const mailtrap = new MailtrapProvider();
export const consoleMail = new ConsoleProvider();

function pickProvider(): MailProvider {
  if (process.env.NODE_ENV === "test") return consoleMail;
  const wanted = (process.env.MAIL_PROVIDER || "").toLowerCase();
  if (wanted === "console") return consoleMail;
  if (wanted === "mailtrap" || mailtrap.isConfigured()) return mailtrap;
  return consoleMail;
}

function from(): string {
  return process.env.MAIL_FROM || "AlumniTrack <no-reply@alumnitrack.test>";
}

export function clientUrl(path = ""): string {
  return `${(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "")}${path}`;
}

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Marka şablonu (DESIGN.md): beyaz kart, Beyazıt mavisi düğme, gölge ve gradyan yok. */
function layout(opts: { heading: string; paragraphs: string[]; button?: { label: string; url: string }; footnote?: string }) {
  const p = opts.paragraphs
    .map((t) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#111827">${esc(t)}</p>`)
    .join("");
  const button = opts.button
    ? `<p style="margin:24px 0"><a href="${esc(opts.button.url)}" style="display:inline-block;background:#1d4f91;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:6px">${esc(opts.button.label)}</a></p>
       <p style="margin:0 0 16px;font-size:13px;color:#5b6472">Düğme çalışmazsa bu bağlantıyı tarayıcına yapıştır:<br><a href="${esc(opts.button.url)}" style="color:#1d4f91;word-break:break-all">${esc(opts.button.url)}</a></p>`
    : "";
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#f8f9fb;font-family:'DM Sans',Segoe UI,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fb;padding:32px 16px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e4e7ec;border-radius:8px">
      <tr><td style="padding:28px 32px">
        <p style="margin:0 0 24px;font-size:15px;font-weight:700;color:#1d4f91">AlumniTrack <span style="font-weight:400;color:#5b6472">· İstanbul Üniversitesi Mezun Ağı</span></p>
        <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111827">${esc(opts.heading)}</h1>
        ${p}${button}
        ${opts.footnote ? `<p style="margin:24px 0 0;font-size:13px;color:#5b6472">${esc(opts.footnote)}</p>` : ""}
      </td></tr>
    </table>
    <p style="margin:16px 0 0;font-size:12px;color:#5b6472">Beyazıt'tan çıkan her yol burada kesişir.</p>
  </td></tr></table></body></html>`;
  const text = [
    opts.heading,
    "",
    ...opts.paragraphs,
    ...(opts.button ? ["", `${opts.button.label}: ${opts.button.url}`] : []),
    ...(opts.footnote ? ["", opts.footnote] : []),
    "",
    "AlumniTrack · İstanbul Üniversitesi Mezun Ağı",
  ].join("\n");
  return { html, text };
}

export class MailService {
  /** Aktif sağlayıcı ve ayar durumu (yönetim paneli için) */
  static status() {
    const provider = pickProvider();
    return {
      provider: provider.name,
      configured: provider.isConfigured(),
      mailtrapConfigured: mailtrap.isConfigured(),
      from: from(),
    };
  }

  static verify(): Promise<void> {
    return pickProvider().verify();
  }

  static async send(message: MailMessage): Promise<MailResult> {
    return pickProvider().send({ ...message, from: from() });
  }

  /**
   * Kullanıcı akışını durdurmadan gönderir: e-posta gitmezse kayıt / şifre işlemi yine başarılı olur,
   * hata logs/error.log yerine terminale yazılır.
   */
  static async sendQuietly(message: MailMessage): Promise<MailResult | null> {
    try {
      return await this.send(message);
    } catch (err: any) {
      console.error(`✉️  E-posta gönderilemedi (${message.category ?? "mail"} -> ${message.to}): ${err?.message ?? err}`);
      return null;
    }
  }

  static verifyEmail(user: { email: string; firstName: string }, link: string, hours: number) {
    const { html, text } = layout({
      heading: "E-postanı doğrula",
      paragraphs: [
        `Merhaba ${user.firstName}, AlumniTrack hesabın oluşturuldu. Giriş yapabilmek için bu adresin sana ait olduğunu doğrula.`,
        `Aşağıdaki bağlantı ${hours} saat geçerli ve yalnızca bir kez kullanılabilir.`,
      ],
      button: { label: "E-postamı doğrula", url: link },
      footnote: "Bu hesabı sen oluşturmadıysan bu e-postayı yok sayabilirsin.",
    });
    return this.sendQuietly({ to: user.email, subject: "AlumniTrack e-postanı doğrula", text, html, category: "verify-email" });
  }

  static welcome(user: { email: string; firstName: string; role: string }) {
    const alumni = user.role === "ALUMNI";
    const { html, text } = layout({
      heading: `Hoş geldin, ${user.firstName}!`,
      paragraphs: [
        "E-postan doğrulandı, hesabın hazır. Beyazıt'tan çıkan her yol burada kesişir: mezunları bul, mentor iste, ilanlara başvur.",
        alumni
          ? "Mezun hesabın bir yöneticinin doğrulamasından sonra mezun dizininde görünecek. Bu sırada profilini tamamlayabilirsin."
          : "Profilini tamamla, sana uygun staj ve iş ilanlarına göz at.",
      ],
      button: { label: "Profilime git", url: clientUrl("/me") },
      footnote: "Bu hesabı sen oluşturmadıysan bu e-postayı yok sayabilirsin.",
    });
    return this.sendQuietly({ to: user.email, subject: "AlumniTrack'e hoş geldin", text, html, category: "welcome" });
  }

  static passwordReset(user: { email: string; firstName: string }, link: string, minutes: number) {
    const { html, text } = layout({
      heading: "Şifreni sıfırla",
      paragraphs: [
        `Merhaba ${user.firstName}, AlumniTrack hesabın için bir şifre sıfırlama isteği aldık.`,
        `Aşağıdaki bağlantı ${minutes} dakika geçerli ve yalnızca bir kez kullanılabilir.`,
      ],
      button: { label: "Yeni şifre belirle", url: link },
      footnote: "Bu isteği sen yapmadıysan bir şey yapmana gerek yok; şifren değişmeyecek.",
    });
    return this.sendQuietly({ to: user.email, subject: "AlumniTrack şifre sıfırlama", text, html, category: "password-reset" });
  }

  static passwordChanged(user: { email: string; firstName: string }) {
    const { html, text } = layout({
      heading: "Şifren değişti",
      paragraphs: [
        `Merhaba ${user.firstName}, AlumniTrack hesabının şifresi az önce değiştirildi.`,
        "Bu değişikliği sen yapmadıysan hemen yeni bir şifre sıfırlama isteği gönder ve yöneticiye haber ver.",
      ],
      button: { label: "Giriş yap", url: clientUrl("/login") },
    });
    return this.sendQuietly({ to: user.email, subject: "AlumniTrack şifren değişti", text, html, category: "password-changed" });
  }

  /** Yönetim panelindeki "Test e-postası gönder" — hata fırlatır ki panel sebebini gösterebilsin. */
  static test(to: string, requestedBy: string) {
    const { html, text } = layout({
      heading: "Test e-postası",
      paragraphs: [
        `Bu e-posta yönetim panelinden ${requestedBy} tarafından gönderildi.`,
        `Sağlayıcı: ${pickProvider().name}. Zaman: ${new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}.`,
        "Bunu görüyorsan e-posta altyapısı çalışıyor.",
      ],
    });
    return this.send({ to, subject: "AlumniTrack test e-postası", text, html, category: "test" });
  }
}
