/**
 * ============================================================================
 * Base HTML Layout Component (MVC View Katmanı)
 * ============================================================================
 * Sunucu taraflı tüm HTML sayfalarının ortak kabuğu.
 * Tasarım: DESIGN.md — "Open plane" kenar çubuğu, Beyazıt mavisi, DM Sans.
 * Stil dosyası: public/css/app.css (statik olarak /css/app.css adresinden).
 * ============================================================================
 */

export interface LayoutOptions {
  title: string;
  activeNav?: "home" | "users" | "announcements" | "docs" | "about";
  alert?: {
    type: "success" | "error" | "info" | "warning";
    message: string;
  };
}

/** Kullanıcı girdisini HTML'e güvenle basmak için */
export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Kişi rozeti (DESIGN.md §6): ada göre sabit açık ton + baş harfler */
export function avatar(name: string, large = false): string {
  const parts = String(name || "?").trim().split(/\s+/);
  const letters = (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toLocaleUpperCase("tr-TR");
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = (h % 8) * 45;
  return `<span class="avatar${large ? " avatar-lg" : ""}" aria-hidden="true" style="background:hsl(${hue} 55% 88%);color:hsl(${hue} 45% 24%)">${esc(letters)}</span>`;
}

const NAV: { group: string; items: { key: LayoutOptions["activeNav"]; href: string; label: string; external?: boolean }[] }[] = [
  {
    group: "Yönetim",
    items: [
      { key: "home", href: "/index.html", label: "Başlangıç" },
      { key: "users", href: "/users", label: "Kullanıcılar" },
      { key: "announcements", href: "/announcements", label: "Duyurular" },
    ],
  },
  {
    group: "Geliştirici",
    items: [
      { key: "docs", href: "/api/swagger", label: "API dokümanı" },
      { key: undefined, href: "/api/health", label: "Sunucu sağlığı" },
      { key: "about", href: "/about", label: "Hakkında" },
    ],
  },
];

function renderNav(active?: LayoutOptions["activeNav"]): string {
  return `<nav class="nav" aria-label="Ana menü">${NAV.map(
    (g) => `
      <div class="nav-group">
        <p>${g.group}</p>
        <ul>${g.items
          .map(
            (i) =>
              `<li><a href="${i.href}"${active && i.key === active ? ' aria-current="page"' : ""}>${i.label}</a></li>`
          )
          .join("")}</ul>
      </div>`
  ).join("")}</nav>`;
}

const WORDMARK = `
  <a href="/index.html" class="wordmark">
    <img src="/brand/mark.svg" alt="" width="26" height="26">
    <span><b>AlumniTrack</b><small>İstanbul Üniversitesi Mezun Ağı</small></span>
  </a>`;

export function renderLayout(content: string, options: LayoutOptions): string {
  const { title, activeNav, alert } = options;

  const alertHtml = alert ? `<div class="alert alert-${alert.type}" role="status">${esc(alert.message)}</div>` : "";

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)} · AlumniTrack</title>
  <link rel="icon" href="/brand/mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/app.css">
</head>
<body>
  <div class="shell">
    <aside class="sidebar">
      <div>
        ${WORDMARK}
        ${renderNav(activeNav)}
      </div>
      <p class="sidebar-foot">MVC görünüm katmanı · Express</p>
    </aside>

    <header class="mobilebar">
      ${WORDMARK}
      <button type="button" class="btn btn-secondary btn-sm" aria-expanded="false" aria-controls="mobile-nav"
        onclick="var m=document.getElementById('mobile-nav');var o=m.hidden;m.hidden=!o;this.setAttribute('aria-expanded',String(o));this.textContent=o?'Kapat':'Menü';">Menü</button>
    </header>
    <div id="mobile-nav" class="mobile-nav" hidden>${renderNav(activeNav)}</div>

    <div class="content">
      <main class="main">
        ${alertHtml}
        ${content}
      </main>
      <footer class="footer">AlumniTrack · İstanbul Üniversitesi Mezun Ağı · Beyazıt'tan çıkan her yol burada kesişir.</footer>
    </div>
  </div>
</body>
</html>`;
}
