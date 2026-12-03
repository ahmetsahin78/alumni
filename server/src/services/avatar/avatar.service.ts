/**
 * İkinci dış servis: Gravatar (profil fotoğrafı).
 *
 *   AuthService / AdminService  ──►  AvatarService  ──►  GravatarProvider (gravatar.com)
 *
 * Gravatar, e-posta adresinin MD5 özetinden bir resim adresi üretir; API anahtarı ya da hesap
 * gerekmez. `d=404` sayesinde kişinin Gravatar'ı yoksa resim 404 döner ve arayüz baş harfli
 * rozete (Avatar bileşeni) geri düşer. Kullanıcının kendi yüklediği `avatarUrl` her zaman önceliklidir.
 */
import { createHash } from "crypto";

export interface AvatarProvider {
  readonly name: string;
  urlFor(email: string, size: number): string;
}

export class GravatarProvider implements AvatarProvider {
  readonly name = "gravatar";

  urlFor(email: string, size: number): string {
    const hash = createHash("md5").update(email.trim().toLowerCase()).digest("hex");
    return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=404&r=g`;
  }
}

const provider: AvatarProvider = new GravatarProvider();

export class AvatarService {
  static enabled(): boolean {
    return process.env.AVATAR_PROVIDER !== "none";
  }

  /** Kullanıcının resmi: kendi yüklediği varsa o, yoksa Gravatar (kapalıysa null). */
  static resolve(user: { email: string; avatarUrl?: string | null }, size = 128): string | null {
    if (user.avatarUrl) return user.avatarUrl;
    return this.enabled() ? provider.urlFor(user.email, size) : null;
  }

  /** Bir kullanıcı nesnesine `avatarUrl` alanını doldurur (API cevapları için). */
  static attach<T extends { email: string; avatarUrl?: string | null }>(user: T, size = 128): T & { avatarUrl: string | null } {
    return { ...user, avatarUrl: this.resolve(user, size) };
  }
}
