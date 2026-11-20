/**
 * ============================================================================
 * Announcement HTML Views (MVC View Katmanı & Homework UI Arayüzü)
 * ============================================================================
 * Duyuruların tarayıcı üzerinden incelenmesi, eklenmesi, düzenlenmesi ve
 * silinmesi. Tasarım: DESIGN.md §7 — kategori sekmeleri + arama + satır listesi,
 * detayda 720px okuma sütunu, formlarda 560px form kartı.
 * ============================================================================
 */

import { IAnnouncement } from "../models/Announcement.model";
import { esc, renderLayout } from "./layout";

const CATEGORIES: [string, string][] = [
  ["General", "Genel"],
  ["Event", "Etkinlik"],
  ["Career", "Kariyer"],
  ["Academic", "Akademik"],
  ["Urgent", "Acil"],
];

const PRIORITIES: [string, string][] = [
  ["Low", "Düşük"],
  ["Medium", "Orta"],
  ["High", "Yüksek"],
];

function categoryLabel(value: string): string {
  const hit = CATEGORIES.find(([v]) => v.toUpperCase() === String(value).toUpperCase());
  return hit ? hit[1] : String(value);
}

function priorityPill(priority: string): string {
  const p = String(priority).toUpperCase();
  const cls = p === "HIGH" ? "pill-negative" : p === "MEDIUM" ? "pill-warning" : "pill-neutral";
  const label = PRIORITIES.find(([v]) => v.toUpperCase() === p)?.[1] ?? priority;
  return `<span class="pill ${cls}">${esc(label)} öncelik</span>`;
}

function formatDate(value: string): string {
  const d = new Date(value);
  return isNaN(d.getTime())
    ? esc(value)
    : d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

function excerpt(text: string, max = 180): string {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  return esc(t.length > max ? t.slice(0, max).trimEnd() + "…" : t);
}

/** Yeni ve düzenleme formunun ortak alanları */
function announcementFields(data: Partial<IAnnouncement> & Record<string, any>): string {
  const category = String(data.category || "General").toUpperCase();
  const priority = String(data.priority || "Medium").toUpperCase();
  return `
    <div class="form-group">
      <label class="form-label" for="title">Başlık</label>
      <input type="text" id="title" name="title" class="form-control" required placeholder="Bahar dönemi mezunlar buluşması" value="${esc(data.title)}">
    </div>

    <div class="form-group">
      <label class="form-label" for="content">Metin</label>
      <textarea id="content" name="content" class="form-control" required placeholder="Ne, ne zaman, nerede, kimler için?">${esc(data.content)}</textarea>
    </div>

    <div class="form-group">
      <label class="form-label" for="author">Yayınlayan</label>
      <input type="text" id="author" name="author" class="form-control" required placeholder="Kariyer Merkezi" value="${esc(data.author)}">
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="category">Kategori</label>
        <select id="category" name="category" class="form-control">
          ${CATEGORIES.map(([v, l]) => `<option value="${v}"${category === v.toUpperCase() ? " selected" : ""}>${l}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="priority">Öncelik</label>
        <select id="priority" name="priority" class="form-control">
          ${PRIORITIES.map(([v, l]) => `<option value="${v}"${priority === v.toUpperCase() ? " selected" : ""}>${l}</option>`).join("")}
        </select>
      </div>
    </div>`;
}

export class AnnouncementViews {
  /**
   * 1. Duyuru Yönetim Paneli ve Liste Arayüzü
   */
  public static renderList(
    announcements: IAnnouncement[],
    filters: { search?: string; category?: string } = {},
    alertMessage?: string
  ): string {
    const query = (category?: string) => {
      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (category) params.set("category", category);
      const s = params.toString();
      return `/announcements${s ? `?${esc(s)}` : ""}`;
    };

    const tabs = [["", "Tümü"], ...CATEGORIES]
      .map(
        ([value, label]) =>
          `<a class="tab" href="${query(value)}"${(filters.category || "") === value ? ' aria-current="page"' : ""}>${label}</a>`
      )
      .join("");

    const rows = announcements
      .map(
        (a) => `
          <tr>
            <td style="padding-top:16px;padding-bottom:16px">
              <a href="/announcements/${a.id}" style="color:var(--text);font-weight:600;font-size:15px">${esc(a.title)}</a>
              <p style="margin-top:4px;max-width:70ch">${excerpt(a.content)}</p>
              <p class="meta">${esc(a.author)} · ${categoryLabel(a.category)}</p>
            </td>
            <td class="hide-sm">${priorityPill(a.priority)}</td>
            <td class="hide-sm tnum" style="white-space:nowrap">${formatDate(a.publishedAt)}</td>
            <td class="end">
              <div class="actions" style="justify-content:flex-end">
                <a href="/announcements/${a.id}/edit" class="btn btn-secondary btn-sm">Düzenle</a>
                <form action="/announcements/${a.id}/delete" method="POST" onsubmit="return confirm('Bu duyuru silinsin mi? Bu işlem geri alınamaz.');">
                  <button type="submit" class="btn btn-danger btn-sm">Sil</button>
                </form>
              </div>
            </td>
          </tr>`
      )
      .join("");

    const hasFilter = Boolean(filters.search || filters.category);
    const body =
      announcements.length > 0
        ? `<div class="table-wrap"><table class="table">
            <thead><tr><th>Duyuru</th><th class="hide-sm">Öncelik</th><th class="hide-sm">Tarih</th><th class="end"><span class="dash">İşlemler</span></th></tr></thead>
            <tbody>${rows}</tbody>
          </table></div>`
        : `<div class="empty">
            <p>${hasFilter ? "Bu filtreye uyan duyuru yok." : "Henüz duyuru yok."}</p>
            <p>${hasFilter ? `<a href="/announcements" class="btn btn-secondary btn-sm">Filtreyi temizle</a>` : `<a href="/announcements/new" class="btn btn-primary btn-sm">İlk duyuruyu yayınla</a>`}</p>
          </div>`;

    const content = `
      <div class="page-head">
        <div>
          <h1 class="page-title">Duyurular</h1>
          <p class="page-sub">Kariyer merkezinden, fakültelerden ve mezun koordinatörlüğünden haberler.</p>
        </div>
        <a href="/announcements/new" class="btn btn-primary">Yeni duyuru yayınla</a>
      </div>

      <nav class="tabs" aria-label="Kategoriler">${tabs}</nav>

      <form method="GET" action="/announcements" class="toolbar" role="search">
        ${filters.category ? `<input type="hidden" name="category" value="${esc(filters.category)}">` : ""}
        <label for="search" class="form-label" style="position:absolute;left:-9999px">Duyuru ara</label>
        <input type="search" id="search" name="search" class="form-control" placeholder="Başlık, metin veya yazar" value="${esc(filters.search)}">
        <button type="submit" class="btn btn-secondary">Ara</button>
        <span class="count"><b>${announcements.length}</b> duyuru</span>
      </form>

      <section class="card" aria-label="Duyuru listesi">${body}</section>
    `;

    return renderLayout(content, {
      title: "Duyurular",
      activeNav: "announcements",
      alert: alertMessage ? { type: "success", message: alertMessage } : undefined,
    });
  }

  /**
   * 2. Tekil Duyuru Detay Görünümü
   */
  public static renderDetail(announcement: IAnnouncement): string {
    const content = `
      <a href="/announcements" class="back">← Duyurular</a>

      <article class="prose">
        <div class="actions" style="margin-bottom:12px">
          ${priorityPill(announcement.priority)}
          <span class="pill pill-accent">${categoryLabel(announcement.category)}</span>
        </div>
        <h1 class="page-title">${esc(announcement.title)}</h1>
        <p class="meta" style="margin:8px 0 24px">${esc(announcement.author)} · <span class="tnum">${formatDate(announcement.publishedAt)}</span></p>
        <div style="font-size:16px;line-height:1.7;white-space:pre-line">${esc(announcement.content)}</div>

        <div class="actions" style="margin-top:32px">
          <a href="/announcements/${announcement.id}/edit" class="btn btn-secondary">Düzenle</a>
          <form action="/announcements/${announcement.id}/delete" method="POST" onsubmit="return confirm('Bu duyuru silinsin mi? Bu işlem geri alınamaz.');">
            <button type="submit" class="btn btn-danger">Sil</button>
          </form>
        </div>
      </article>
    `;

    return renderLayout(content, {
      title: announcement.title,
      activeNav: "announcements",
    });
  }

  /**
   * 3. Yeni Duyuru Ekleme Formu
   */
  public static renderCreateForm(formData: any = {}, errorMessage?: string): string {
    const content = `
      <a href="/announcements" class="back">← Duyurular</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">Yeni duyuru</h1>
          <p class="page-sub">Yayınlanan duyuru tüm mezunların panosunda görünür.</p>
        </div>
      </div>

      <section class="card form-card" aria-label="Duyuru formu">
        <form action="/announcements" method="POST" class="card-body">
          ${announcementFields(formData)}
          <div class="form-foot">
            <button type="submit" class="btn btn-primary">Duyuruyu yayınla</button>
            <a href="/announcements" class="btn btn-secondary">Vazgeç</a>
          </div>
        </form>
      </section>
    `;

    return renderLayout(content, {
      title: "Yeni duyuru",
      activeNav: "announcements",
      alert: errorMessage ? { type: "error", message: errorMessage } : undefined,
    });
  }

  /**
   * 4. Duyuru Düzenleme Formu
   */
  public static renderEditForm(announcement: IAnnouncement, errorMessage?: string): string {
    const content = `
      <a href="/announcements/${announcement.id}" class="back">← ${esc(announcement.title)}</a>
      <div class="page-head">
        <div>
          <h1 class="page-title">Duyuruyu düzenle</h1>
          <p class="page-sub">${esc(announcement.author)} · ${formatDate(announcement.publishedAt)}</p>
        </div>
      </div>

      <section class="card form-card" aria-label="Duyuru formu">
        <form action="/announcements/${announcement.id}/edit" method="POST" class="card-body">
          ${announcementFields(announcement as any)}
          <div class="form-foot">
            <button type="submit" class="btn btn-primary">Değişiklikleri kaydet</button>
            <a href="/announcements/${announcement.id}" class="btn btn-secondary">Vazgeç</a>
          </div>
        </form>
      </section>
    `;

    return renderLayout(content, {
      title: `Düzenle: ${announcement.title}`,
      activeNav: "announcements",
      alert: errorMessage ? { type: "error", message: errorMessage } : undefined,
    });
  }
}
