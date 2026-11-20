/**
 * Kişi rozeti (DESIGN.md §6): ada göre sabit, açık bir ton + baş harfler.
 * Aynı isim her zaman aynı rengi alır; tonlar 45° adımlarla dağılır.
 */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toLocaleUpperCase("tr-TR");
}

export function avatarHue(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 8) * 45;
}

/** Inline style: pastel zemin + koyu yazı (koyu temada da okunur). */
export function avatarStyle(name: string): { background: string; color: string } {
  const hue = avatarHue(name);
  return { background: `hsl(${hue} 55% 88%)`, color: `hsl(${hue} 45% 24%)` };
}
